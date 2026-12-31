/**
 * @file server.js
 * @side server
 */

"use strict";

// ----------------------------------------------------------------------------

let pingUpdateInterval = 3000; // ms between ping updates

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStart", thisResource, function(event, resource) {
	setInterval(updatePlayerScoreboardPing, pingUpdateInterval);
});

// ----------------------------------------------------------------------------

function updatePlayerScoreboardPing() {
	getClients().forEach((client) => {
		// Synced data goes to every client, so only send it when it changed
		let ping = client.ping;
		if (client.getData("v.ping") !== ping) {
			client.setData("v.ping", ping, true);
		}
	});
}

// ----------------------------------------------------------------------------

function updatePlayerScoreboardGTAIV(client, episode, gameMode) {
	// IMPORTANT: The "true" sends it to every client. Without it, the scoreboard has no episode or gamemode to show and fails on GTA
	// IV.
	client.setData("v.ivinfo", [episode, gameMode], true);
}

// ----------------------------------------------------------------------------

function getClientFromParams(params) {
	if (typeof server == "undefined") {
		let clients = getClients();
		for (let i in clients) {
			if (clients[i].name.toLowerCase().indexOf(params.toLowerCase()) != -1) {
				return clients[i];
			}
		}
	} else {
		let clients = getClients();
		if (isNaN(params)) {
			for (let i in clients) {
				if (clients[i].name.toLowerCase().indexOf(params.toLowerCase()) != -1) {
					return clients[i];
				}
			}
		} else {
			let clientID = Number(params) || 0;
			if (typeof clients[clientID] != "undefined") {
				return clients[clientID];
			}
		}
	}

	return false;
}

// ----------------------------------------------------------------------------

// IMPORTANT: The name has a dot at the end, and it has to be the same in client.js. Changing only one side means the server never
// gets this info.
addNetworkHandler("v.ivinfo.", function(client, episode, gameMode) {
	//console.log(`${client.name}'s episode is ${episode} and gamemode is ${gameMode}`);
	updatePlayerScoreboardGTAIV(client, episode, gameMode);
});

// ----------------------------------------------------------------------------
