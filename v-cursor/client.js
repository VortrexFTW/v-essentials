"use strict";

// ===========================================================================

// Cursor types. "hotspot" is the pixel of the image that sits on the mouse position
let cursorTypes = {
	arrow: { path: "cursor.png", size: new Vec2(16.0, 24.0), hotspot: new Vec2(0.0, 0.0) },
	text: { path: "cursor-text.png", size: new Vec2(9.0, 19.0), hotspot: new Vec2(4.0, 9.0) },
	pointer: { path: "cursor-pointer.png", size: new Vec2(17.0, 22.0), hotspot: new Vec2(5.0, 0.0) },
};

// A type set by setCursorType() goes back to the arrow this long after the last call (ms), so a GUI that closes or
// stops can't leave its cursor behind
let cursorTypeTimeout = 200;

// ===========================================================================

// Current state (not config)
let cursorImages = {};
let cursorType = "arrow";
let cursorTypeTicks = 0;

// ===========================================================================

bindEventHandler("OnResourceReady", thisResource, (event, resource) => {
	for (let type in cursorTypes) {
		let cursorStream = openFile(cursorTypes[type].path);
		if (cursorStream != null) {
			cursorImages[type] = graphics.loadPNG(cursorStream);
			// IMPORTANT: Closes the file once the image is loaded. Without this, the file stays open until the game closes.
			cursorStream.close();
		}
	}
});

// ===========================================================================

// For GUI resources: call every frame while the mouse is over something that needs a cursor other than the arrow
function setCursorType(type) {
	cursorType = cursorTypes[type] ? type : "arrow";
	cursorTypeTicks = sdl.ticks;
}

exportFunction("setCursorType", setCursorType);

// ===========================================================================

function drawCursor() {
	if (gui.cursorEnabled) {
		let type = (sdl.ticks - cursorTypeTicks <= cursorTypeTimeout) ? cursorType : "arrow";
		if (!cursorImages[type]) {
			type = "arrow";
		}

		let cursor = cursorTypes[type];
		let position = new Vec2(gui.cursorPosition.x - cursor.hotspot.x, gui.cursorPosition.y - cursor.hotspot.y);
		graphics.drawRectangle(cursorImages[type], position, cursor.size);
	}
}

// ===========================================================================

// Handlers for the same event run in the order they were added, and script GUIs (MexUI) also draw in OnDrawnHUD.
// Adding this one again moves it to the end, so the cursor is drawn on top of them.
function addCursorDrawHandler() {
	removeEventHandler("OnDrawnHUD");
	addEventHandler("OnDrawnHUD", (event) => {
		drawCursor();
	});
}

// ===========================================================================

addCursorDrawHandler();

// Any resource that starts after this one (including a restarted GUI resource) may draw in OnDrawnHUD too
addEventHandler("OnResourceReady", (event, resource) => {
	addCursorDrawHandler();
});

// ===========================================================================
