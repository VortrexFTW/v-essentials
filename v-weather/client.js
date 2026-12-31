/**
 * @file client.js
 * @side client
 */

"use strict";

// ===========================================================================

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

// ===========================================================================

let fallingSnow = false;
let groundSnow = false;
let forceSnow = false;
let heavySnow = false;
let snowConfetti = false;
let snowBumpiness = 1.0;

addNetworkHandler("v.snow", (fallingSnow, groundSnow, forceSnow, heavySnow, snowConfetti, snowBumpiness) => {
	if (snowing != fallingSnow) {
		snowing = fallingSnow;
	}

	if (snow.enabled != groundSnow) {
		snow.enabled = groundSnow;
	}

	if (snow.confetti != snowConfetti) {
		snow.confetti = snowConfetti;
	}

	if (snow.bumpiness != snowBumpiness) {
		snow.bumpiness = snowBumpiness;
	}

	if (heavySnow == true) {
		if (snowing) {
			snow.addFlakes();
		}
	} else {
		snow.clearFlakes();
	}

	if (snow.forced != forceSnow) {
		forceSnowing(forceSnow);
	}
});

// ===========================================================================

addNetworkHandler("v.weather.param", (paramId, value) => {
	setMafiaWeatherParam(paramId, value);
});

// ===========================================================================

addNetworkHandler("v.weather.params", (paramsJSON) => {
	let params = JSON.parse(paramsJSON);
	for (let paramId in params) {
		setMafiaWeatherParam(Number(paramId), params[paramId]);
	}
});

// ===========================================================================

// Mafia 2's day template and season, kept to set again when the game wasn't ready for it
let mafiaTwoWeather = null;
let mafiaTwoWinter = false;

addNetworkHandler("v.weather.m2", (template, winter) => {
	// IMPORTANT: Kept so OnMapLoaded can set it once the city is loaded. Without this, players who join while it loads keep the wrong
	// weather.
	mafiaTwoWeather = template;
	mafiaTwoWinter = winter;
	applyMafiaTwoWeather();
});

// ===========================================================================

function applyMafiaTwoWeather() {
	if (game.game != V_GAME_MAFIA_TWO || mafiaTwoWeather == null) {
		return false;
	}

	// Both throw until the city and its weather are loaded, OnMapLoaded tries again
	try {
		if (game.winter != mafiaTwoWinter) {
			game.winter = mafiaTwoWinter;
		}
		game.setWeather(mafiaTwoWeather);
	} catch (error) {
		return false;
	}

	return true;
}

// ===========================================================================

bindEventHandler("OnResourceStart", thisResource, (event, resource) => {
	if (game.game == V_GAME_MAFIA_TWO) {
		triggerNetworkEvent("v.weather.m2");
		return;
	}

	if (game.game == V_GAME_MAFIA_ONE) {
		// Ask server for weather params
		triggerNetworkEvent("v.weather.params");
		return;
	}

	if (game.game < V_GAME_GTA_III || game.game > V_GAME_GTA_IV) {
		console.warn("Snow is not supported on this game!");
		return;
	}

	// Ask server for snow settings
	triggerNetworkEvent("v.snow");
});

// ===========================================================================

addEventHandler("OnMapLoaded", (event, mapName) => {
	if (game.game == V_GAME_MAFIA_TWO) {
		if (!applyMafiaTwoWeather()) {
			triggerNetworkEvent("v.weather.m2");
		}
		return;
	}

	if (game.game != V_GAME_MAFIA_ONE) {
		return;
	}

	// A new map starts with its own weather, so ask the server to re-send the params
	// IMPORTANT: Without this, the server's weather is lost each time the map changes.
	triggerNetworkEvent("v.weather.params");
});

// ===========================================================================

function setMafiaWeatherParam(paramId, value) {
	if (game.game != V_GAME_MAFIA_ONE) {
		return false;
	}

	// The game takes on/off as a number
	game.setWeatherParam(paramId, (typeof value == "boolean") ? Number(value) : value);
}

// ===========================================================================
