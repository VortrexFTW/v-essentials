// ----------------------------------------------------------------------------

let gameAnnounceColour = gameAnnounceColours[game.game];
let gameName = gameNames[game.game];

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStop", thisResource, function (event, resource) {
	//unbindKey(SDLK_m);
});

// ----------------------------------------------------------------------------

addCommandHandler("clear", function (cmdName, params, client) {
	for (let i = 0; i <= 19; i++) {
		global.message("", COLOUR_BLACK);
	}
	console.log(`[${thisResource.name}] Chatbox cleared`);
});

// ----------------------------------------------------------------------------

function outputSandboxMessage(messageText) {
	// IMPORTANT: The sandbox also works in singleplayer, where there's no server to pass the message on. Without this check, no
	// messages are shown there.
	if (isConnected) {
		console.log(`[${thisResource.name}] ${localClient.name} ${messageText}`);
		triggerNetworkEvent("sb.msg", messageText);
	} else {
		console.log(`[${thisResource.name}] You ${messageText}`);
		message(`You ${messageText}`, gameAnnounceColour);
	}
}

// ----------------------------------------------------------------------------
