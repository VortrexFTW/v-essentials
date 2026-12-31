/**
 * @file server.js
 * @side server
 */

"use strict";

// ----------------------------------------------------------------------------

let outputColor = toColour(72, 144, 48, 255);
let errorMessageColour = toColour(237, 67, 55, 255);
let syntaxMessageColour = toColour(200, 200, 200, 255);

// ----------------------------------------------------------------------------

addCommandHandler("jse", function (command, params, client) {
	// IMPORTANT: SECURITY. This command runs any code on the server. Without this check, any player could take over the server and
	// read its files.
	if (!client.administrator) {
		return false;
	}

	if (!params || params == "") {
		messageClient("Syntax: /jse <code>", client, syntaxMessageColour);
		return false;
	}

	eval(params);

	console.log("JavaScript server code executed: " + String(params));
	messageClient("JavaScript server code executed: " + String(params), client, outputColor);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("jsr", function (command, params, client) {
	// IMPORTANT: SECURITY. Same as in /jse above. Without this check, any player could run code on the server.
	if (!client.administrator) {
		return false;
	}

	if (!params || params == "") {
		messageClient("Syntax: /jsr <code>", client, syntaxMessageColour);
		return false;
	}

	// NOTE: The brackets make the code an expression, so its value can be shown. Without them, code that starts with { doesn't return
	// an object.
	let returnVal = eval("(" + params + ")");

	console.log("JavaScript server code executed: " + String(params));
	console.log("Returns: " + returnVal);

	messageClient("JavaScript server code executed: " + String(params), client, outputColor);
	messageClient("Returns: " + returnVal, client, outputColor);
	return true;
});

// ----------------------------------------------------------------------------
