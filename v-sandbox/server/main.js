/**
 * @file main.js
 * @side server
 */

// ----------------------------------------------------------------------------

let serverGame = server.game;

// ----------------------------------------------------------------------------

let gameAnnounceColour = gameAnnounceColours[serverGame];
let gameName = gameNames[serverGame];

// ----------------------------------------------------------------------------

// NOTE: SECURITY. There's no check on who sends this or what they send. That's fine for a sandbox server where everyone may build,
// but a modified client can delete any element. Don't run v-sandbox next to a gamemode like crp-gamemode without adding checks to
// its network handlers.
addNetworkHandler("sb.e.del", function (client, element) {
	destroyElement(element);
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.e.syncer", function (client, element) {
	// IMPORTANT: Only an element's syncer can move or change it properly. Without this, elements spawned by a player may not react to
	// that player's commands.
	element.syncer = client.index;
});

// ----------------------------------------------------------------------------

function getSyncerFromID(syncerID) {
	let clients = getClients();
	for (let i in clients) {
		if (i == syncerID) {
			return clients[i];
		}
	}
}

// ----------------------------------------------------------------------------

addNetworkHandler("sb.msg", function (client, messageText) {
	//console.log("[Sandbox] " + String(client.name) + " " + messageText);
	outputSandboxMessage(client, messageText);
});

// ----------------------------------------------------------------------------

function outputSandboxMessage(client, messageText) {
	message(`${client.name} ${messageText}`, gameAnnounceColour);
}

// ----------------------------------------------------------------------------

addEventHandler("OnPlayerQuit", function (event, client, disconnectReason) {
	// IMPORTANT: Waits so the player who left is no longer counted. Without the delay, the server never looks empty and the cleanup
	// doesn't run.
	setTimeout(beginSandboxCleanup, 5000);
});

// ----------------------------------------------------------------------------

function beginSandboxCleanup() {
	// IMPORTANT: The restart deletes everything that was spawned. Without this check, that happens each time anybody leaves, while
	// others are still playing.
	if (getClients().length == 0) {
		//console.log(`[Sandbox] Server is empty. Restarting sandbox to clean up.`);
		thisResource.restart();
	}
}

// ----------------------------------------------------------------------------
