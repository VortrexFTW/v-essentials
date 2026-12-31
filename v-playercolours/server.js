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

addEventHandler("OnPlayerJoined", function(event, client) {
	// IMPORTANT: The "true" at the end sends the colour to every client. v-chat, v-nametags, v-scoreboard and v-playerblips all read
	// "v.colour", so without it (or with another name) they show everyone in white.
	client.setData("v.colour", getRandomColour(), true);
});

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStart", thisResource, function(event, resource) {
	getClients().forEach(function(client) {
		let colour = getRandomColour();
		client.removeData("v.colour");
		client.setData("v.colour", colour, true);
		if (client.player != null) {
			client.player.removeData("v.colour");
			client.player.setData("v.colour", colour, true);
		}
	});

	if (server.game == V_GAME_GTA_IV) {
		triggerNetworkEvent("v.colour", null);
	}
});

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStop", thisResource, function(event, resource) {
	getClients().forEach(function(client) {
		client.removeData("v.colour");
		if (client.player != null) {
			client.player.removeData("v.colour");
		}
	});

	if (server.game == V_GAME_GTA_IV) {
		triggerNetworkEvent("v.colour", null);
	}
});

// ----------------------------------------------------------------------------

addEventHandler("OnPedSpawn", function(event, ped) {
	if (ped.isType(ELEMENT_PLAYER)) {
		setTimeout(function() {
			let client = getPlayerClient(ped);
			if (client != null) {
				let colour = client.getData("v.colour");
				ped.setData("v.colour", colour, true);

				if (server.game == V_GAME_GTA_IV) {
					triggerNetworkEvent("v.colour", null);
				}
			}
		}, 500);
	}
});

// ----------------------------------------------------------------------------

function getPlayerClient(player) {
	let clients = getClients();
	for (let i in clients) {
		if (clients[i].player == player) {
			return clients[i];
		}
	}

	return null;
}

// ----------------------------------------------------------------------------

function getRandomColour() {
	return toColour(getRandom(32, 255), getRandom(32, 255), getRandom(32, 255), 255);
}

// ----------------------------------------------------------------------------

function getRandom(min, max) {
	// IMPORTANT: The + 1 makes the highest number possible too. Without it, max is never returned.
	return Math.floor(Math.random() * (Number(max) - Number(min) + 1)) + Number(min);
}

// ----------------------------------------------------------------------------
