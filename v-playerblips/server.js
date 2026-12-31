/**
 * @file server.js
 * @side server
 */

"use strict";

// ----------------------------------------------------------------------------

function destroyBlipsAttachedTo(element) {
	// IMPORTANT: Blips are children of the ped they're attached to, so they're removed along with it. Without this, old blips stay on
	// the map after a player dies or leaves.
	element.children.forEach(function (value, index, array) {
		if (value.isType(ELEMENT_BLIP)) {
			destroyElement(value);
		}
	});
}

// ----------------------------------------------------------------------------

function attachBlipToPed(ped) {
	let colour = COLOUR_WHITE;
	if (ped.getData("v.colour") != null) {
		colour = ped.getData("v.colour");
	} else {
		let client = getClientFromPlayerElement(ped);
		if (client != null) {
			colour = client.getData("v.colour");
		}
	}
	let blip = game.createBlipAttachedTo(ped, 0, 2, Number(colour), true, false);
	// IMPORTANT: Makes the blip show from anywhere on the map. The out distance has to stay higher than the in distance. Without
	// these, players far away have no blip.
	blip.streamInDistance = 999998;
	blip.streamOutDistance = 999999;
	//blip.existsFor(client, false);

	return blip;
}

// ----------------------------------------------------------------------------

// Add blips to existing players
bindEventHandler("OnResourceStart", thisResource, (event, resource) => {
	// Mafia 2 has no blip elements, the client puts players on the game's own map instead
	if (typeof GAME_MAFIA_TWO != "undefined" && server.game == GAME_MAFIA_TWO) {
		return;
	}

	getClients().forEach(function (client) {
		if (client.player != null) {
			client.player.streamInDistance = 999998;
			client.player.streamOutDistance = 999999;
			attachBlipToPed(client.player);
		}
	});
});

// ----------------------------------------------------------------------------

// Add blips to players when they spawn
addEventHandler("OnPedSpawn", (event, ped) => {
	if (!(typeof GAME_MAFIA_TWO != "undefined" && server.game == GAME_MAFIA_TWO) && ped.isType(ELEMENT_PLAYER)) {
		attachBlipToPed(ped);
	}
});

// ----------------------------------------------------------------------------

addEventHandler("OnElementDestroy", (event, element) => {
	destroyBlipsAttachedTo(element);
});

// ----------------------------------------------------------------------------

// Stop players getting their own blips
addEventHandler("OnElementStreamIn", (event, element, client) => {
	if (element.isType(ELEMENT_BLIP)) {
		let attachee = element.parent;
		if (attachee != null && attachee == client.player) {
			// IMPORTANT: Stops this blip from being sent to the player it's attached to. Without this, players see a blip on top of
			// themselves.
			event.preventDefault();
		}
	}
});

// ----------------------------------------------------------------------------
