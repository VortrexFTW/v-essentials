/**
 * @file server.js
 * @side server
 */

"use strict";

// ===========================================================================

let timer = null;
let scriptConfig = null;
let configFileName = "config.json"; // Local config file (gitignored, not committed). Missing values are filled in with the defaults below

// Defaults used to fill in anything missing from the config file
let defaultInterval = 300000; // Milliseconds between tips
let defaultMessages = [
	"Try GTAC's sister mod, Mafia Connected",
	"Find help for GTA Connected on the discord!",
	"Visit the GTA Connected discord!",
	"Visit the GTA Connected forum!",
	"Find a bug? Report it on the bug tracker: bugs.gtaconnected.com"
];

// ===========================================================================

bindEventHandler("OnResourceStart", thisResource, (event, resource) => {
	// Load the config. A missing file is created with the defaults.
	let configFile = loadTextFile(configFileName);
	let isNewConfig = (configFile == null || configFile == "");
	if (isNewConfig) {
		console.log(`[${thisResource.name}] ${configFileName} not found. A new one will be created ...`);
		scriptConfig = {};
	} else {
		scriptConfig = JSON.parse(configFile);
		if (scriptConfig == null) {
			console.error(`[${thisResource.name}] Could not parse ${configFileName}. Resource stopping ...`);
			event.preventDefault();
			// IMPORTANT: Stops here when config.json has a mistake in it. Without this, the code below fails on the missing config. The
			// user's file isn't overwritten, so it can still be fixed.
			return false;
		}
	}

	// Fill in any missing config values with defaults, and save the config file if anything changed
	let oldConfig = JSON.stringify(scriptConfig, null, '\t');

	if (typeof scriptConfig.interval == "undefined") {
		scriptConfig.interval = defaultInterval;
	}

	if (typeof scriptConfig.messages == "undefined") {
		// IMPORTANT: slice() makes a copy. Without it, changing the config's list would change the defaults too.
		scriptConfig.messages = defaultMessages.slice();
	}

	let newConfig = JSON.stringify(scriptConfig, null, '\t');
	if (oldConfig != newConfig || isNewConfig) {
		console.log(`[${thisResource.name}] Fixed missing config stuff`);
		saveTextFile(configFileName, newConfig);
	}

	timer = setInterval(() => {
		let randomId = getRandom(0, scriptConfig.messages.length - 1);
		message(scriptConfig.messages[randomId], COLOUR_WHITE);
	}, scriptConfig.interval);
});

// ===========================================================================

bindEventHandler("OnResourceStop", thisResource, (event, resource) => {
	// IMPORTANT: Stops the timer when the resource stops. Without this, it could keep running next to the new one after a restart.
	if (timer != null) {
		clearInterval(timer);
	}

	collectAllGarbage();
});

// ===========================================================================

function getRandom(min, max) {
	// IMPORTANT: The + 1 makes the last tip possible too. Without it, the last tip in the list is never shown.
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ===========================================================================
