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

bindEventHandler("OnResourceStart", thisResource, (event, resource) => {
	if (server.game != V_GAME_GTA_IV) {
		console.error(`The v-trafficdensity resource only works on GTA IV`);
		event.preventDefault();
		// IMPORTANT: Stops on every game but GTA IV. Without this, clients on other games get events that use natives they don't have.
		thisResource.stop();
		return false;
	}

	// IMPORTANT: null means everyone. Without this, players who are already connected keep the old density after a resource restart.
	sendDataToPlayer(null);
});

// ----------------------------------------------------------------------------

addEventHandler("OnPlayerJoined", (event, client) => {
	sendDataToPlayer(client);
});

// ----------------------------------------------------------------------------

function sendDataToPlayer(client) {
	// IMPORTANT: Only settings that are in the server's config are sent, so the rest keep the game's own values. Without these
	// checks, missing ones are sent as null and turn into 0 (no traffic).
	if (server.getCVar("CarDensity") != null) {
		triggerNetworkEvent("v.cardensity", client, server.getCVar("CarDensity"));
	}

	if (server.getCVar("PedDensity") != null) {
		triggerNetworkEvent("v.peddensity", client, server.getCVar("PedDensity"));
	}

	if (server.getCVar("ParkedCarDensity") != null) {
		triggerNetworkEvent("v.parkedcardensity", client, server.getCVar("ParkedCarDensity"));
	}

	if (server.getCVar("OverrideNumberOfParkedCars") != null) {
		triggerNetworkEvent("v.parkedcarnum", client, server.getCVar("OverrideNumberOfParkedCars"));
	}

	if (server.getCVar("ForceCarsToParkTooClose") != null) {
		triggerNetworkEvent("v.forcecloseparkedcars", client, server.getCVar("ForceCarsToParkTooClose"));
	}

	if (server.getCVar("DontSuppressAnyCarModels") != null) {
		triggerNetworkEvent("v.dontsuppresscarmodels", client, server.getCVar("DontSuppressAnyCarModels"));
	}
}

// ----------------------------------------------------------------------------
