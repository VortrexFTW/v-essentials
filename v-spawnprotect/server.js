/**
 * @file server.js
 * @side server
 */

"use strict";

// ----------------------------------------------------------------------------

let scriptConfig = null;
let configFileName = "config.json"; // Local config file (gitignored, not committed). Missing values are filled in with defaults
let configNetworkEventName = "v.spawnprotect.config"; // Network event used to send the config to clients

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStart", thisResource, (event, resource) => {
	// IMPORTANT: Stops the resource from starting when config.json has a mistake in it. Without this, it runs without a config and
	// clients never get one.
	if (!loadConfig()) {
		event.preventDefault();
		return false;
	}
});

// ----------------------------------------------------------------------------

// Clients request the config once their side of the resource is ready
addNetworkHandler(configNetworkEventName, (client) => {
	sendConfigToClient(client);
});

// ----------------------------------------------------------------------------

function sendConfigToClient(client) {
	// IMPORTANT: A client can ask before the config is loaded. Without this check, it's sent the text "null" and reports a config
	// error.
	if (scriptConfig == null) {
		return false;
	}

	triggerNetworkEvent(configNetworkEventName, client, JSON.stringify(scriptConfig));
	return true;
}

// ----------------------------------------------------------------------------

function loadConfig() {
	let configFile = loadTextFile(configFileName);
	if (configFile == null || configFile == "") {
		console.log(`[${thisResource.name}] ${configFileName} not found. A new one will be created ...`);
		scriptConfig = {};
		fixMissingConfigStuff(false);
		return true;
	}

	scriptConfig = JSON.parse(configFile);
	if (scriptConfig == null) {
		console.error(`[${thisResource.name}] Could not parse ${configFileName}. Resource stopping ...`);
		return false;
	}

	fixMissingConfigStuff();
	return true;
}

// ----------------------------------------------------------------------------

// Fills in any missing config values with defaults, and saves the config file if anything changed
function fixMissingConfigStuff(checkOldConfig = true) {
	let oldConfig = JSON.stringify(scriptConfig, null, '\t');

	if (typeof scriptConfig.spawnProtectionAreas == "undefined") {
		scriptConfig.spawnProtectionAreas = [];
	}

	if (typeof scriptConfig.canSpawnVehiclesInProtectedArea == "undefined") {
		scriptConfig.canSpawnVehiclesInProtectedArea = false;
	}

	if (typeof scriptConfig.showSpawnProtectionMessage == "undefined") {
		scriptConfig.showSpawnProtectionMessage = true;
	}

	let newConfig = JSON.stringify(scriptConfig, null, '\t');
	// IMPORTANT: Only writes the file when something was added. Without this check, config.json is written on every start, even when
	// nothing changed.
	if (oldConfig != newConfig || !checkOldConfig) {
		console.log(`[${thisResource.name}] Fixed missing config stuff`);
		saveConfig();
	}
}

// ----------------------------------------------------------------------------

function saveConfig() {
	let configText = JSON.stringify(scriptConfig, null, '\t');
	if (!configText) {
		console.error(`[${thisResource.name}] Config could not be stringified`);
		return false;
	}

	saveTextFile(configFileName, configText);
	return true;
}

// ----------------------------------------------------------------------------
