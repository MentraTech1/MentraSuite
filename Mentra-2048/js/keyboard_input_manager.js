function KeyboardInputManager() {
  this.events = {};
  this.listen();
}

KeyboardInputManager.prototype.on = function (event, callback) {
  if (!this.events[event]) {
    this.events[event] = [];
  }
  this.events[event].push(callback);
};

KeyboardInputManager.prototype.emit = function (event, data) {
  var callbacks = this.events[event];
  if (callbacks) {
    callbacks.forEach(function (callback) {
      callback(data);
    });
  }
};

KeyboardInputManager.prototype.listen = function () {
  var self = this;

  var map = {
    38: 0, // Up
    39: 1, // Right
    40: 2, // Down
    37: 3, // Left
    75: 0, // Vim up
    76: 1, // Vim right
    74: 2, // Vim down
    72: 3, // Vim left
    87: 0, // W
    68: 1, // D
    83: 2, // S
    65: 3  // A
  };

  // Respond to direction keys
  document.addEventListener("keydown", function (event) {
    // Never hijack typing in the name field (or any form control)
    var t = event.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;

    var modifiers = event.altKey || event.ctrlKey || event.metaKey ||
                    event.shiftKey;
    var key       = event.which || event.keyCode;
    var mapped    = map[key];

    if (modifiers) return;

    if (mapped !== undefined) {
      event.preventDefault();
      self.emit("move", mapped);
    }

    if (key === 82) self.restart(event);                          // R restarts
    if (key === 90 || key === 85) { event.preventDefault(); self.emit("undo"); } // Z / U undo
  });

  // Buttons (click covers mouse, touch, pen and keyboard-activated links)
  this.bindButtonPress(".retry-button", this.restart);
  this.bindButtonPress(".restart-button", this.restart);
  this.bindButtonPress(".keep-playing-button", this.keepPlaying);
  this.bindButtonPress(".undo-button", this.undo);

  // Swipe / drag on the board (touch, mouse and pen through Pointer Events)
  var gameContainer = document.getElementsByClassName("game-container")[0];
  var startX = 0, startY = 0, tracking = false, activeId = null;

  function finish(endX, endY) {
    var dx = endX - startX, dy = endY - startY;
    var absDx = Math.abs(dx), absDy = Math.abs(dy);
    // threshold scales with board size so it feels right on every device
    var threshold = Math.max(14, Math.min(40, gameContainer.clientWidth * 0.06));
    if (Math.max(absDx, absDy) > threshold) {
      // (right : left) : (down : up)
      self.emit("move", absDx > absDy ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
    }
  }

  if (window.PointerEvent) {
    gameContainer.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (event.target.closest && event.target.closest(".game-message .btn")) return;
      if (tracking) { tracking = false; activeId = null; return; } // second finger: ignore gesture
      tracking = true;
      activeId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
    });

    window.addEventListener("pointerup", function (event) {
      if (!tracking || event.pointerId !== activeId) return;
      tracking = false; activeId = null;
      finish(event.clientX, event.clientY);
    });

    window.addEventListener("pointercancel", function () {
      tracking = false; activeId = null;
    });
  } else {
    gameContainer.addEventListener("touchstart", function (event) {
      if (event.touches.length > 1) return;
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      event.preventDefault();
    }, { passive: false });
    gameContainer.addEventListener("touchmove", function (event) { event.preventDefault(); }, { passive: false });
    gameContainer.addEventListener("touchend", function (event) {
      if (event.touches.length > 0) return;
      finish(event.changedTouches[0].clientX, event.changedTouches[0].clientY);
    });
  }
};

KeyboardInputManager.prototype.restart = function (event) {
  event.preventDefault();
  this.emit("restart");
};

KeyboardInputManager.prototype.keepPlaying = function (event) {
  event.preventDefault();
  this.emit("keepPlaying");
};

KeyboardInputManager.prototype.undo = function (event) {
  event.preventDefault();
  this.emit("undo");
};

KeyboardInputManager.prototype.bindButtonPress = function (selector, fn) {
  var button = document.querySelector(selector);
  if (!button) return;
  var handler = fn.bind(this);
  button.addEventListener("click", handler);
  // make role="button" links usable with the keyboard
  button.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") handler(e);
  });
};
