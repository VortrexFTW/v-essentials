"use strict";

// ===========================================================================

let startTime = 0;

// ===========================================================================

bindEventHandler("OnResourceStart", thisResource, function (event, resource) {
	// IMPORTANT: Everyone's audio is timed from this one value, in seconds. If it stays 0, the clients take it as "not received yet"
	// and play nothing.
	startTime = Date.now() / 1000;
});

// ===========================================================================

addNetworkHandler("v.audio.startTime", function (client) {
	// Client is asking for start time
	triggerNetworkEvent("v.audio.startTime", client, startTime);
});

// ===========================================================================
