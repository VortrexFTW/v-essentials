/**
 * @file client.js
 * @side client
 */

"use strict";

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

// Only Mafia 2 needs this, its clock is on the client (game.timeOfDay, 0-1 for the whole day)
let timeHour = -1;
let timeMinute = 0;

// ----------------------------------------------------------------------------

// IMPORTANT: The time is kept even when it can't be set yet, so OnMapLoaded can set it later. Without this, players who join while
// the city loads keep the wrong time.
addNetworkHandler("v.time", (hour, minute) => {
	timeHour = hour;
	timeMinute = minute;

	if (game.game != V_GAME_MAFIA_TWO || timeHour == -1) {
		return;
	}

	// Throws until the city's weather is loaded, OnMapLoaded tries again
	try {
		game.timeOfDay = (timeHour + (timeMinute / 60)) / 24;
	} catch (error) {
	}
});

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStart", thisResource, (event, resource) => {
	if (game.game == V_GAME_MAFIA_TWO) {
		// IMPORTANT: Asks for the time after a resource restart, when OnMapLoaded doesn't fire again. Without this, the time stays
		// wrong until the server's next change.
		triggerNetworkEvent("v.time");
	}
});

// ----------------------------------------------------------------------------

addEventHandler("OnMapLoaded", (event, mapName) => {
	if (game.game != V_GAME_MAFIA_TWO) {
		return;
	}

	if (timeHour == -1) {
		triggerNetworkEvent("v.time");
		return;
	}

	try {
		game.timeOfDay = (timeHour + (timeMinute / 60)) / 24;
	} catch (error) {
		triggerNetworkEvent("v.time");
	}
});

// ----------------------------------------------------------------------------
