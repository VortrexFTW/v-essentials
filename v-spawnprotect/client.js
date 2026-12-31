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

let scriptConfig = null;
let configNetworkEventName = "v.spawnprotect.config"; // Network event used to get the config from the server

// ----------------------------------------------------------------------------

let gameIdentifiers = [
	"invalid",
	"gta:iii",
	"gta:vc",
	"gta:sa",
	"invalid",
	"gta:iv",
	"gta:eflc",
	"invalid",
	"invalid",
	"invalid",
	"mafia:one",
	"mafia:two",
	"mafia:three",
	"mafia:one_de",
];

// ----------------------------------------------------------------------------

let spawnProtectionCheckInterval = 100; // Milliseconds between checks for being in a spawn protection area

let spawnProtectionMessageEnabled = true;
let spawnProtectionMessageFont = null;
let spawnProtectionMessageText = `SPAWN PROTECTION ENABLED`;
let spawnProtectionMessageColour = COLOUR_ORANGE;

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStart", thisResource, (event, resource) => {
	exportFunction("isPlayerInSpawnProtectionArea", isPlayerInSpawnProtectionArea);
	exportFunction("canSpawnVehiclesInProtectedArea", canSpawnVehiclesInProtectedArea);
	spawnProtectionMessageFont = lucasFont.createDefaultFont(14.0, "Roboto", "Light");
});

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceReady", thisResource, (event, resource) => {
	// IMPORTANT: Asks the server for the config. Without this, scriptConfig stays null and there are no protected areas at all.
	triggerNetworkEvent(configNetworkEventName);
});

// ----------------------------------------------------------------------------

addNetworkHandler(configNetworkEventName, (configText) => {
	scriptConfig = JSON.parse(configText);
	if (scriptConfig == null) {
		console.error(`[${thisResource.name}] Could not parse config received from server`);
		return false;
	}

	fixMissingConfigStuff();
});

// ----------------------------------------------------------------------------

let spawnProtected = null;
let inSpawnProtectionArea = false; // Updated every spawnProtectionCheckInterval

addEventHandler("OnDrawnHUD", function (event, deltaTime) {
	if (inSpawnProtectionArea) {
		if (scriptConfig.showSpawnProtectionMessage == true) {
			if (spawnProtectionMessageFont != null) {
				spawnProtectionMessageFont.render(
					spawnProtectionMessageText,
					[0, game.height - 30],
					game.width,
					0.5,
					0.0,
					spawnProtectionMessageFont.size,
					spawnProtectionMessageColour,
					true,
					true,
					false,
					true
				);
			}
		}
	}
});

// ----------------------------------------------------------------------------

setInterval(function () {
	let state = isPlayerInSpawnProtectionArea();
	inSpawnProtectionArea = state;

	// IMPORTANT: Only changes the protection when the player enters or leaves an area. Without this check, it's set 10 times a second
	// and overrides any other script that makes the player invincible.
	if (localPlayer == null || spawnProtected === state) {
		return;
	}

	if (typeof natives != "undefined") {
		natives.setCharProofs(localPlayer, state, state, state, state, state);
	} else if (game.game == V_GAME_MAFIA_TWO) {
		localPlayer.invulnerable = state;
	} else {
		// NOTE: Other games don't get any protection here, only the message. Other resources can still use the exported functions to
		// block damage or vehicles.
		return;
	}

	spawnProtected = state;
}, spawnProtectionCheckInterval);

// ----------------------------------------------------------------------------

function isPlayerInSpawnProtectionArea() {
	if (scriptConfig == null) {
		return false;
	}

	if (localPlayer == null) {
		return false;
	}

	let playerPosition = localPlayer.position;
	for (let i in scriptConfig.spawnProtectionAreas) {
		if (doesGameMatch(scriptConfig.spawnProtectionAreas[i][0], game.game)) {
			let areaPosition = scriptConfig.spawnProtectionAreas[i][1];
			// IMPORTANT: The config is sent as JSON, which turns positions into plain arrays. Without this, distance() below doesn't
			// get a Vec3 and fails.
			if (Array.isArray(areaPosition)) {
				areaPosition = new Vec3(areaPosition[0], areaPosition[1], areaPosition[2]);
			}

			if (playerPosition.distance(areaPosition) <= scriptConfig.spawnProtectionAreas[i][2]) {
				if (game.game == V_GAME_GTA_IV) {
					if (scriptConfig.spawnProtectionAreas[i][3] == game.ivGamemode) {
						return true;
					}
				} else {
					return true;
				}
			}
		}
	}

	return false;
}

// ----------------------------------------------------------------------------

function canSpawnVehiclesInProtectedArea() {
	if (scriptConfig == null) {
		return false;
	}

	return scriptConfig.canSpawnVehiclesInProtectedArea;
}

// ----------------------------------------------------------------------------

function fixMissingConfigStuff() {
	if (typeof scriptConfig.spawnProtectionAreas == "undefined") {
		scriptConfig.spawnProtectionAreas = [];
	}

	if (typeof scriptConfig.canSpawnVehiclesInProtectedArea == "undefined") {
		scriptConfig.canSpawnVehiclesInProtectedArea = false;
	}

	if (typeof scriptConfig.showSpawnProtectionMessage == "undefined") {
		scriptConfig.showSpawnProtectionMessage = true;
	}
}

// ----------------------------------------------------------------------------

function doesGameMatch(game1, game2) {
	let gameId = -1;
	if (isNaN(game1)) {
		gameId = gameIdentifiers.indexOf(game1.toLowerCase());
	} else {
		gameId = game1;
	}

	if (gameId == game2) {
		return true;
	}
	return false;
}

// ----------------------------------------------------------------------------
