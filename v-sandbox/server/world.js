/**
 * @file world.js
 * @side server
 */

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.garage`, function (client, garageId, state) {
	let outputMessage = ``;

	gameGarages[server.game][garageId][3] = state;

	triggerNetworkEvent(`sb.w.garage`, null, garageId, gameGarages[server.game][garageId][3]);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.time`, function (client, hour, minute) {
	// IMPORTANT: SECURITY. These change the world for everyone, so only admins can use them. The client's own check can be skipped by
	// a modified client, so it has to be done here too.
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	let outputMessage = ``;

	if (server.game == V_GAME_MAFIA_ONE || server.game == V_GAME_MAFIA_TWO) {
		// MafiaC has no server-side time, so each client sets it
		triggerNetworkEvent(`sb.w.time`, null, hour, minute);
	} else {
		game.time.hour = hour;
		game.time.minute = minute;
	}

	outputMessage = `set the time to ${makeReadableTime(hour, minute)}`;
	outputSandboxMessage(client, outputMessage);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.trains`, function (client, state) {
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	let outputMessage = ``;

	trainsEnabled[server.game] = state;
	game.trainsEnabled = state;

	triggerNetworkEvent(`sb.w.trains`, null, state);

	outputMessage = String((trainsEnabled[server.game]) ? `enabled` : `disabled`) + ` trains`;
	outputSandboxMessage(client, outputMessage);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.planes`, function (client, state) {
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	let outputMessage = ``;

	planesEnabled[server.game] = state;
	game.planesEnabled = state;

	outputMessage = String((planesEnabled[server.game]) ? `enabled` : `disabled`) + ` airplanes`;
	outputSandboxMessage(client, outputMessage);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.ssvbridge`, function (client, state) {
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	let outputMessage = ``;

	ssvBridgeEnabled = state;
	game.ssvBridgeEnabled = state;

	outputMessage = String((state) ? `enabled` : `disabled`) + ` the Shoreside Vale bridge`;
	outputSandboxMessage(client, outputMessage);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.civilians`, function (client, state) {
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	let outputMessage = ``;

	civiliansEnabled[server.game] = state;
	triggerNetworkEvent(`sb.w.civilians`, null, state);

	outputMessage = String((state) ? `enabled` : `disabled`) + ` civilians`;
	outputSandboxMessage(client, outputMessage);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.traffic`, function (client, state) {
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	let outputMessage = ``;

	trafficEnabled[server.game] = state;
	triggerNetworkEvent(`sb.w.traffic`, null, state);

	outputMessage = String((state == true) ? `enabled` : `disabled`) + ` traffic`;
	outputSandboxMessage(client, outputMessage);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.civiliandensity`, function (client, density) {
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	let outputMessage = ``;

	civilianDensity[server.game] = density;
	triggerNetworkEvent(`sb.w.civiliandensity`, null, civilianDensity[server.game]);

	outputMessage = `set civilian density to ` + String(density);
	outputSandboxMessage(client, outputMessage);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.gamespeed`, function (client, gamespeed) {
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	let outputMessage = ``;

	triggerNetworkEvent(`sb.w.gamespeed`, null, gamespeed);

	outputMessage = `set game speed to ` + String(gamespeed);
	outputSandboxMessage(client, outputMessage);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.trafficdensity`, function (client, density) {
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	let outputMessage = ``;

	trafficDensity[server.game] = density;
	triggerNetworkEvent(`sb.w.trafficdensity`, null, trafficDensity[server.game]);

	outputMessage = `set traffic density to ` + String(density);
	outputSandboxMessage(client, outputMessage);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.door`, function (client, doorName, state, flag1, flag2) {
	triggerNetworkEvent(`sb.w.door`, null, doorName, state, flag1, flag2);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.doorangle`, function (client, doorName, angle) {
	triggerNetworkEvent(`sb.w.doorangle`, null, doorName, angle);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.bridge`, function (client, bridgeName, state) {
	triggerNetworkEvent(`sb.w.bridge`, null, bridgeName, state);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.actorstate`, function (client, actorName, state) {
	triggerNetworkEvent(`sb.w.actorstate`, null, actorName, state);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.actoractstate`, function (client, actorName, state) {
	triggerNetworkEvent(`sb.w.actoractstate`, null, actorName, state);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.actorunload`, function (client, actorName) {
	triggerNetworkEvent(`sb.w.actorunload`, null, actorName);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.citypart`, function (client, streamingLine) {
	triggerNetworkEvent(`sb.w.citypart`, null, streamingLine);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.weather`, function (client, weatherName) {
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	triggerNetworkEvent(`sb.w.weather`, null, weatherName);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.winter`, function (client, state) {
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	triggerNetworkEvent(`sb.w.winter`, null, state);
	outputSandboxMessage(client, `${(state) ? `made it` : `ended`} winter`);
});

// ----------------------------------------------------------------------------

// Made on the server so there's only one explosion
addNetworkHandler(`sb.w.explosion`, function (client, position, radius, force) {
	game.createExplosion(position, radius, force);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.w.map`, function (client, mapName) {
	// IMPORTANT: SECURITY. Without this check, any player can change the map for the whole server.
	if (!client.administrator) {
		messageClient(`You must be an administrator to change this!`, client, errorMessageColour);
		return false;
	}

	outputSandboxMessage(client, `changed the map to ${mapName}`);
	game.changeMap(mapName);
});

// ----------------------------------------------------------------------------
