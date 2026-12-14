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
			return false;
		}
	}

	// Fill in any missing config values with defaults, and save the config file if anything changed
	let oldConfig = JSON.stringify(scriptConfig, null, '\t');

	if (typeof scriptConfig.interval == "undefined") {
		scriptConfig.interval = defaultInterval;
	}

	if (typeof scriptConfig.messages == "undefined") {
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
	if (timer != null) {
		clearInterval(timer);
	}

	collectAllGarbage();
});

// ===========================================================================

function getRandom(min, max) {
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ===========================================================================
