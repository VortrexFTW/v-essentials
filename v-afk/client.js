"use strict";

let isFocused = true;

// ----------------------------------------------------------------------------

addEventHandler("OnLostFocus", (event) => {
	isFocused = false;
	// IMPORTANT: Network events only work on a server. Without this check, ALT+TABbing in singleplayer tries to send one with no
	// server to send it to.
	if (isConnected) {
		console.log(`[${thisResource.name}] AFK`);
		triggerNetworkEvent("v.afk", true);
	}
});

// ----------------------------------------------------------------------------

addEventHandler("OnFocus", (event) => {
	isFocused = true;
	if (isConnected) {
		console.log(`[${thisResource.name}] Not AFK`);
		triggerNetworkEvent("v.afk", false);
	}
});

// ----------------------------------------------------------------------------
