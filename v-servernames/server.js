/**
 * @file server.js
 * @side server
 */

"use strict";

// ===========================================================================

let serverName = "";
let nameTimer = null;
let scriptConfig = null;
let configFileName = "config.json"; // Local config file (gitignored, not committed). Missing values are filled in with the defaults below

// Defaults used to fill in anything missing from the config file
let defaultChangeInterval = 10000; // Milliseconds between name changes
let defaultRandomNames = [
	"Keepin' it real",
	"Now with added stuff!",
	"Now with even more stuff!",
	"Stop, hammertime!",
	"Sublime!",
	"Tell your friends!",
	"That's no moon!",
	"The bee's knees!",
	"The sky is the limit!",
	"Ultimate edition!",
	"Very fun!"
];

// ===========================================================================

bindEventHandler("OnResourceStart", thisResource, (event, resource) => {
	console.warn("Using the v-servernames resource will get your server blocked from the list.");
	console.warn("Shutting down the v-servernames resource ...");
	// IMPORTANT: This resource turns itself off on purpose, because changing the server's name all the time gets it blocked from the
	// server list. Nothing below this runs. Removing these lines turns the name changing back on.
	thisResource.stop();
	return false;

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

	if (typeof scriptConfig.changeInterval == "undefined") {
		scriptConfig.changeInterval = defaultChangeInterval;
	}

	if (typeof scriptConfig.randomNames == "undefined") {
		scriptConfig.randomNames = defaultRandomNames.slice();
	}

	let newConfig = JSON.stringify(scriptConfig, null, '\t');
	if (oldConfig != newConfig || isNewConfig) {
		console.log(`[${thisResource.name}] Fixed missing config stuff`);
		saveTextFile(configFileName, newConfig);
	}

	serverName = server.name;
	nameTimer = setInterval(() => {
		let randomName = getRandom(0, scriptConfig.randomNames.length - 1);
		server.name = `${serverName} - ${scriptConfig.randomNames[randomName]}`;
	}, scriptConfig.changeInterval);
});

// ===========================================================================

bindEventHandler("OnResourceStop", thisResource, (event, resource) => {
	if (nameTimer != null) {
		clearInterval(nameTimer);
	}

	// IMPORTANT: Puts the server's own name back. Without this, it keeps the last random name after the resource stops.
	server.name = serverName;
	collectAllGarbage();
});

// ===========================================================================

function getRandom(min, max) {
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ===========================================================================
