/**
 * @file server.js
 * @side server
 */

"use strict";

let scriptConfig = null;
let configFileName = "config.json"; // Local config file (gitignored, not committed). Missing values are filled in with the defaults below

// Defaults used to fill in anything missing from the config file
let defaultStartHour = 12;
let defaultStartMinute = 0;
let defaultUseRealTime = true;
let defaultTimeZone = "America/New_York";
let defaultLocale = "en-US";

// Real time
let realTimeUpdateInterval = 1000; // Milliseconds between setting the game's time to the real time
let realTimeOffsetUpdateInterval = 60000; // Milliseconds between working out the time zone's offset again. It only changes with daylight saving

let realTimeOffset = 0; // Milliseconds between the server's local time and the time zone's
let lastRealTimeOffsetUpdate = 0;

// The time Mafia 2 clients should have, since its clock is only on the client
let currentHour = 12;
let currentMinute = 0;

// ----------------------------------------------------------------------------

// Games
const V_GAME_GTA_III = 1;
const V_GAME_GTA_VC = 2;
const V_GAME_GTA_SA = 3;
const V_GAME_GTA_UG = 4;
const V_GAME_GTA_IV = 5;
const V_GAME_GTA_IV_EFLC = 6;
const V_GAME_GTA_V = 50;
const V_GAME_MAFIA_ONE = 10;
const V_GAME_MAFIA_TWO = 11;
const V_GAME_MAFIA_THREE = 12;
const V_GAME_MAFIA_ONE_DE = 13;

// ----------------------------------------------------------------------------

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

	if (typeof scriptConfig.startHour == "undefined") {
		scriptConfig.startHour = defaultStartHour;
	}

	if (typeof scriptConfig.startMinute == "undefined") {
		scriptConfig.startMinute = defaultStartMinute;
	}

	if (typeof scriptConfig.useRealTime == "undefined") {
		scriptConfig.useRealTime = defaultUseRealTime;
	}

	if (typeof scriptConfig.timeZone == "undefined") {
		scriptConfig.timeZone = defaultTimeZone;
	}

	if (typeof scriptConfig.locale == "undefined") {
		scriptConfig.locale = defaultLocale;
	}

	let newConfig = JSON.stringify(scriptConfig, null, '\t');
	if (oldConfig != newConfig || isNewConfig) {
		console.log(`[${thisResource.name}] Fixed missing config stuff`);
		saveTextFile(configFileName, newConfig);
	}

	if (server.game == V_GAME_MAFIA_ONE) {
		console.warn("Time is not available on Mafia: The City of Lost Heaven!");
		event.preventDefault();
		// IMPORTANT: Mafia 1 has no server time. Without this, the code below fails on game.time.
		return false;
	}

	if (scriptConfig.useRealTime == true) {
		updateRealTime();
		setInterval(updateRealTime, realTimeUpdateInterval);
	} else {
		setTime(Number(scriptConfig.startHour), Number(scriptConfig.startMinute));
	}
});

// ----------------------------------------------------------------------------

function updateRealTime() {
	// Converting to another time zone is slow, so only the offset is worked out, and not every time
	let now = Date.now();
	if (now - lastRealTimeOffsetUpdate >= realTimeOffsetUpdateInterval) {
		let zoneDate = new Date(new Date(now).toLocaleString(scriptConfig.locale, {
			timeZone: scriptConfig.timeZone
		}));

		// The converted time has no milliseconds, so round to the minute
		// IMPORTANT: This is the difference between the two time zones, so it's added to the current time below. Without it, the game
		// shows the server computer's own local time.
		realTimeOffset = Math.round((zoneDate.getTime() - now) / 60000) * 60000;
		lastRealTimeOffsetUpdate = now;
	}

	let date = new Date(now + realTimeOffset);
	setTime(date.getHours(), date.getMinutes());
}

// ----------------------------------------------------------------------------

function setTime(hour, minute) {
	if (server.game == V_GAME_MAFIA_TWO) {
		// IMPORTANT: Real time is checked every second, but only changes once a minute. Without this check, every client is sent the
		// same time every second.
		if (hour == currentHour && minute == currentMinute) {
			return;
		}

		currentHour = hour;
		currentMinute = minute;
		triggerNetworkEvent("v.time", null, hour, minute);
		return;
	}

	game.time.hour = hour;
	game.time.minute = minute;
}

// ----------------------------------------------------------------------------

// Mafia 2 clients ask once the city is up, the time can't be set before that
addNetworkHandler("v.time", (client) => {
	if (server.game == V_GAME_MAFIA_TWO) {
		triggerNetworkEvent("v.time", client, currentHour, currentMinute);
	}
});

// ----------------------------------------------------------------------------
