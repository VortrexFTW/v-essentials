/**
 * @file client.js
 * @side client
 */

"use strict";

// ----------------------------------------------------------------------------

let smallGameMessageFontFile = (typeof gta != "undefined") ? "fonts/pricedown.ttf" : "fonts/aurora-condensed-bold.ttf";
let smallGameMessageFont = null;
let smallGameMessageText = "";
let smallGameMessageColour = COLOUR_WHITE;
let smallGameMessageTimer = null;

// GTA Connected only
let blockedScripts = [];

let tokenData = {};

// ----------------------------------------------------------------------------

bindEventHandler("onResourceReady", thisResource, function (event, resource) {
	let fontStream = openFile(smallGameMessageFontFile);
	if (fontStream != null) {
		smallGameMessageFont = lucasFont.createFont(fontStream, 20.0);
		fontStream.close();
	}
});

// ----------------------------------------------------------------------------

if (typeof gta != "undefined") {
	addEventHandler("OnProcess", function (event, deltaTime) {
		// IMPORTANT: The game can start a script again at any time, so blocked ones are stopped every frame. Without this,
		// /blockscript does nothing.
		blockedScripts.forEach((blockedScript) => {
			game.terminateScript(blockedScript);
		});
	});
}

// ----------------------------------------------------------------------------

addEventHandler("OnDrawnHUD", function (event) {
	if (smallGameMessageFont != null) {
		if (smallGameMessageText != "") {
			smallGameMessageFont.render(
				smallGameMessageText,
				[0, game.height - 50],
				game.width,
				0.5,
				0.0,
				smallGameMessageFont.size,
				smallGameMessageColour,
				true,
				true,
				false,
				true
			);
		}
	}
});

// ----------------------------------------------------------------------------

addNetworkHandler("smallGameMessage", function (text, colour, duration) {
	//console.log(`Showing small game message: ${text} for ${duration}ms`);

	if (smallGameMessageText != "") {
		// IMPORTANT: Cancels the previous message's timer. Without this, it removes the new message too early.
		clearTimeout(smallGameMessageTimer);
	}

	smallGameMessageColour = colour;
	smallGameMessageText = text;

	smallGameMessageTimer = setTimeout(function () {
		smallGameMessageText = "";
		smallGameMessageColour = COLOUR_WHITE;
		smallGameMessageTimer = null;
	}, duration);
});

// ----------------------------------------------------------------------------

addNetworkHandler("requestGameScripts", function () {
	if (typeof gta != "undefined") {
		triggerNetworkEvent("receiveGameScripts", game.getActiveScripts());
	}
});

// ----------------------------------------------------------------------------

addNetworkHandler("receiveBlockedScripts", function (scripts) {
	blockedScripts = scripts;
});

// ----------------------------------------------------------------------------

addNetworkHandler("receiveConsoleMessage", function (messageText) {
	console.warn(messageText);
});

// ----------------------------------------------------------------------------

// IMPORTANT: This is how an admin is recognised: the client saves a secret token per server and sends it back here. Without this,
// nobody gets their admin level when they join.
addNetworkHandler("v.admin.token", function (serverToken) {
	console.log(`[${thisResource.name}] Server requested token check ...`);
	let tokenFile = loadTextFile("token.json");
	if (tokenFile == "") {
		console.log(`[${thisResource.name}] token.json doesn't exist. Initializing new data ...`);
		tokenData = {};
	}

	tokenData = JSON.parse(tokenFile);
	if (tokenData == null) {
		console.log(`[${thisResource.name}] token.json is malformed. Initializing new data ...`);
		tokenData = {};
	}

	let token = "";
	if (typeof tokenData[serverToken] == "undefined") {
		console.log(`[${thisResource.name}] Token not added for server ${serverToken}`);
	} else {
		console.log(`[${thisResource.name}] Token available for ${serverToken}`);
		token = tokenData[serverToken];
	}

	console.log(`[${thisResource.name}] Sending token to server ${serverToken} ...`);
	triggerNetworkEvent("v.admin.token", token);
});

// ----------------------------------------------------------------------------

addNetworkHandler("v.admin.token.save", function (token, serverToken) {
	console.log(`[${thisResource.name}] Server requested token save ...`);
	let tokenFile = loadTextFile("token.json");
	if (tokenFile == "" || tokenFile == null) {
		console.log(`[${thisResource.name}] token.json doesn't exist. Creating a new one ...`);
		tokenData = {};
	}

	tokenData = JSON.parse(tokenFile);
	if (tokenData == null) {
		console.log(`[${thisResource.name}] token.json is malformed. Initializing new data ...`);
		tokenData = {};
	}

	console.log(`[${thisResource.name}] Saving token.json ...`);
	// IMPORTANT: Tokens are stored per server, so being an admin on one doesn't replace the token for another. Changing this key
	// makes every admin lose access until they're added again.
	tokenData[serverToken] = token;
	saveTextFile("token.json", JSON.stringify(tokenData, null, '\t'));
	console.log(`[${thisResource.name}] token.json saved`);
});

// ----------------------------------------------------------------------------
