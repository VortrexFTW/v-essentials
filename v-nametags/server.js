/**
 * @file server.js
 * @side server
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

bindEventHandler("OnResourceStart", thisResource, function (event, resource) {
	if (server.game == V_GAME_GTA_IV) {
		console.warn(`[${thisResource.name}] resource doesn't work on GTA IV. Stopping resource ...`);
		thisResource.stop();
		return false;
	}
});

// ----------------------------------------------------------------------------

// IMPORTANT: Passes a ped's armour on to every client, for the armour bar. SECURITY: the values come
// from the client. Without the check, a modified client could change the armour shown for anyone.
addNetworkHandler("armour", function (client, ped, armour) {
	if (ped == null || ped != client.player || typeof armour != "number") {
		return;
	}

	triggerNetworkEvent("armour", null, ped, armour);
});

// ----------------------------------------------------------------------------
