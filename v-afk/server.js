/**
 * @file server.js — IMPORTANT: Registers the two custom events. Without these, the triggerEvent calls below...
 * @side server
 */

"use strict";

// ----------------------------------------------------------------------------

// IMPORTANT: Registers the two custom events. Without these, the triggerEvent calls below fail and no other resource can listen for
// them.
addEvent("OnPlayerGameFocused", 1); // When game is focused (game is now the active window)
addEvent("OnPlayerGameDefocused", 1); // When the game is defocused (game is NOT the active window anymore, player probably ALT+TAB to something else)

// ----------------------------------------------------------------------------

addEventHandler("OnPlayerJoined", (event, client) => {
	client.setData("v.afk", 0, true);
});

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStart", thisResource, (event, client) => {
	let clients = getClients();
	for (let i in clients) {
		// IMPORTANT: Players who were already connected never fire OnPlayerJoined for this resource, so their value is set here.
		// Without this, they have no v.afk value after a resource restart.
		if (clients[i].getData("v.afk") == null) {
			clients[i].setData("v.afk", 0, true);
		}
	}
});

// ----------------------------------------------------------------------------

addNetworkHandler("v.afk", (client, state) => {
	if (state == true) {
		client.setData("v.afk", 1, true);
		// IMPORTANT: The player can ALT+TAB before they've spawned. Without this check, client.player.setData fails on null.
		if (client.player != null) {
			console.log(`[${thisResource.name}] ${client.name}[${client.index} is now AFK`);
			client.player.setData("v.afk", 1, true);
			triggerEvent("OnPlayerGameDefocused", client, client);
		}
	} else {
		client.setData("v.afk", 0, true);
		if (client.player != null) {
			console.log(`[${thisResource.name}] ${client.name}[${client.index} is no longer AFK`);
			client.player.setData("v.afk", 0, true);
			triggerEvent("OnPlayerGameFocused", client, client);
		}
	}
});

// ----------------------------------------------------------------------------
