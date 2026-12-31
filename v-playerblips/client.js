/**
 * @file client.js — Mafia 2 has no blip elements, so other players go on the game's own map instead (the ga...
 * @side client
 */

"use strict";

// ----------------------------------------------------------------------------

// Mafia 2 has no blip elements, so other players go on the game's own map instead (the game keeps it through skin changes)
addEventHandler("OnPedSpawn", function (event, ped) {
	if (typeof GAME_MAFIA_TWO != "undefined" && game.game == GAME_MAFIA_TWO) {
		if (ped != localPlayer && ped.isType(ELEMENT_PLAYER)) {
			ped.onRadar = true;
		}
	}
});

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStart", thisResource, function (event, resource) {
	if (typeof GAME_MAFIA_TWO != "undefined" && game.game == GAME_MAFIA_TWO) {
		getElementsByType(ELEMENT_PLAYER).forEach(function (ped) {
			if (ped != localPlayer) {
				ped.onRadar = true;
			}
		});
		return;
	}

	let clients = getClients();
	for (let i in clients) {
		if (clients[i] != localClient) {
			setClientBlip(clients[i], clients[i].getData("v.colour"));
		}
	}
});

// ----------------------------------------------------------------------------

addEventHandler("OnElementStreamIn", function (event, ped) {
	//if(ped.type == ELEMENT_PLAYER) {
	//	if(ped != localPlayer) {
	//		if(ped.getData("v.blip") == null) {
	//			setPlayerBlip(ped);
	//		}
	//	} else {
	//		setTimeout(destroyElement, 500, ped.getData("v.blip"));
	//	}
	//}
});

// ----------------------------------------------------------------------------

function getClientFromPed(ped) {
	let clients = getClients();
	for (let i in clients) {
		if (clients[i].player != null) {
			if (clients[i].player == ped) {
				return clients[i];
			}
		}
	}

	return false;
}

// ----------------------------------------------------------------------------

function setPlayerBlip(player) {
	if (localPlayer == player) {
		return false;
	}

	let colour = COLOUR_WHITE;
	if (player.getData("v.colour")) {
		colour = player.getData("v.colour");
	}
	let tempBlip = createBlipAttachedTo(player, 0, 2, colour);
	player.setData("v.blip", tempBlip);
}

// ----------------------------------------------------------------------------

function setClientBlip(client, colour) {
	let tempBlip = createBlipAttachedTo(client.player, 0, 2, colour);
}

// ----------------------------------------------------------------------------

// IMPORTANT: Takes the players off Mafia 2's map again. Without this, they stay on it after the resource stops.
bindEventHandler("OnResourceStop", thisResource, function (event, resource) {
	if (typeof GAME_MAFIA_TWO != "undefined" && game.game == GAME_MAFIA_TWO) {
		getElementsByType(ELEMENT_PLAYER).forEach(function (ped) {
			ped.onRadar = false;
		});
	}
});

// ----------------------------------------------------------------------------
