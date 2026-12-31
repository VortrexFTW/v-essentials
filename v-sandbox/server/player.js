/**
 * @file player.js
 * @side server
 */

// ----------------------------------------------------------------------------

let playerPosition = {};
let playerHeading = {};

let teleportTo = {};

// ----------------------------------------------------------------------------

addEventHandler(`OnPlayerJoin`, function (event, client) {
	client.setData(`sb.p.connecttime`, new Date().getTime());
});

// ----------------------------------------------------------------------------

// IMPORTANT: IDs are used again for new players. Without this cleanup, a new player could get an old teleport request or position.
addEventHandler(`OnPlayerQuit`, function (event, client, disconnectReason) {
	playerPosition[client.index] = null;
	playerHeading[client.index] = null;
	teleportTo[client.index] = null;
});

// ----------------------------------------------------------------------------

addNetworkHandler("v.ivplr", function (client, position, heading) {
	playerPosition[client.index] = position;
	playerHeading[client.index] = heading;
});

// ----------------------------------------------------------------------------

addCommandHandler(`goto`, function (cmdName, params, client) {
	if (isParamsInvalid(params)) {
		messageClient(`/goto <player name/id>`, client, gameAnnounceColours[serverGame]);
		return false;
	}

	let tempClient = getClientFromParams(params);

	//console.log(`getClientFromParams - ${params} - ${typeof params} - ${tempClient}`)

	if (!tempClient) {
		messageClient(`That player doesn't exist!`, client, errorMessageColour);
		return false;
	}

	// IMPORTANT: Without this check, players can teleport to admins who are watching someone or working.
	if (tempClient.administrator) {
		if (!client.administrator) {
			messageClient(`You can't teleport to an administrator!`, client, errorMessageColour);
			return false;
		}
	}

	if (tempClient == client) {
		messageClient(`You can't teleport to yourself!`, client, errorMessageColour);
		return false;
	}

	if (typeof playerPosition[tempClient.index] == "undefined" || playerPosition[tempClient.index] == null) {
		messageClient(`There was an error. Player isn't spawned perhaps?`, client, errorMessageColour);
		return false;
	}

	if (client.administrator == true) {
		setTimeout(function () {
			let position = getPosInFrontOfPos(playerPosition[tempClient.index], playerHeading[tempClient.index], 2);
			triggerNetworkEvent(`sb.p.goto`, client, position);
		}, 500);
		outputSandboxMessage(client, `teleported to ${tempClient.name} (Using /goto)`);
	} else {
		// IMPORTANT: Players who aren't admins have to be accepted first. This is what /accept looks for. Without this, their request
		// can't be accepted.
		teleportTo[tempClient.index] = client;
		messageClient(`[#FF9900]${client.name} wants to teleport to you. Use [#99999]/accept[#FF9900] to accept or ignore to decline`, tempClient);
		messageClient(`[#FF9900]You sent a teleport request to ${tempClient.name}. Please wait for them to accept`, client);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler(`accept`, function (cmdName, params, client) {
	if (typeof teleportTo[client.index] == "undefined") {
		messageClient(`You don't have a teleport request`, client, errorMessageColour);
		return false;
	}

	// IMPORTANT: Without this check, /accept with no open request fails on the code below.
	if (teleportTo[client.index] == null) {
		messageClient(`You don't have a teleport request`, client, errorMessageColour);
		return false;
	}

	let position = getPosInFrontOfPos(playerPosition[client.index], playerHeading[client.index], 2);
	triggerNetworkEvent(`sb.p.goto`, teleportTo[client.index], position);

	outputSandboxMessage(teleportTo[client.index], `teleported to ${client.name} (Using /goto)`);

	// IMPORTANT: Each request works once. Without this, /accept can be used over and over to pull the other player back.
	teleportTo[client.index] = null;
});

// ----------------------------------------------------------------------------

addCommandHandler(`get`, function (cmdName, params, client) {
	if (isParamsInvalid(params)) {
		messageClient(`/get <player name/id>`, client, gameAnnounceColours[serverGame]);
		return false;
	}

	let tempClient = getClientFromParams(params);

	if (!tempClient) {
		messageClient(`That player doesn't exist!`, client, errorMessageColour);
		return false;
	}

	// IMPORTANT: SECURITY. Without this check, any player can pull anyone else to them.
	if (!client.administrator) {
		messageClient(`You need to be an administrator to teleport people to you!`, client, errorMessageColour);
		return false;
	}

	if (tempClient.index == client.index) {
		messageClient(`You can't teleport yourself to yourself!`, client, errorMessageColour);
		return false;
	}

	let position = getPosInFrontOfPos(client.player.position, client.player.heading, 2);
	tempClient.player.interior = client.player.interior;
	tempClient.player.dimension = client.player.dimension;
	setTimeout(function () {
		triggerNetworkEvent(`sb.p.goto`, tempClient, position, client.player.interior, client.player.dimension);
	}, 500);

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler(`gotopos`, function (cmdName, params, client) {
	if (isParamsInvalid(params)) {
		messageClient(`/gotopos <x> <y> <z>`, client, syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(` `);
	let positionX = splitParams[0] || client.player.position.x;
	let positionY = splitParams[1] || client.player.position.y;
	let positionZ = splitParams[2] || client.player.position.z;

	triggerNetworkEvent(`sb.p.goto`, client, parseFloat(positionX), parseFloat(positionY), parseFloat(positionZ));
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.skin`, function (client, skin, position, heading) {
	if (server.game == V_GAME_GTA_IV) {
		spawnPlayer(client, position, heading, skin);
	} else {
		client.player.modelIndex = skin;
	}
	//message(client.name + ` changed their skin to ` + skinNames[server.game][skinId], gameAnnounceColours[serverGame]);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.hp`, function (client, playerId, health) {
	let ped = getElementFromId(playerId);
	if (ped == null) {
		return false;
	}

	ped.setData(`v.health`, Number(health), true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.health`);
	setTimeout(function () {
		// IMPORTANT: The ped can be gone by the time this runs (an ID of -1). Without this check, removing its data fails. The other
		// delayed removals in this resource have the same check.
		if (ped.id != -1 && ped.getData(`v.health`) != null) {
			ped.removeData(`v.health`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.scale`, function (client, clientId, scaleFactor) {
	triggerNetworkEvent(`sb.p.scale`, null, clientId, scaleFactor);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.ar`, function (client, playerId, armour) {
	let ped = getElementFromId(playerId);
	if (ped == null) {
		return false;
	}

	ped.setData(`v.armour`, Number(armour), true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.armour`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.armour`) != null) {
			ped.removeData(`v.armour`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.limb`, function (client, bodyPartId) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.removeBodyPart`, bodyPartId, true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.removeBodyPart`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.removeBodyPart`) != null) {
			ped.removeData(`v.removeBodyPart`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

//addNetworkHandler(`sb.p.crouching`, function(client, player, state) {
//	triggerNetworkEvent(`sb.p.crouching`, null, player, state);
//});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.god`, function (client, playerId, godMode) {
	let ped = getElementFromId(playerId);
	if (ped == null) {
		return false;
	}

	ped.setData(`v.invincible`, godMode, true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.invincible`);
});

// ----------------------------------------------------------------------------

addCommandHandler(`underwater`, function (cmdName, params, client) {
	if (game.game == V_GAME_GTA_SA) {
		let skin = client.player.modelIndex;
		destroyElement(client.player);
		spawnPlayer(client, new Vec3(2729.91, -2592.13, -12.508), skin);
		return true;
	}
});

// ----------------------------------------------------------------------------

addCommandHandler(`connecttime`, function (command, params, client) {
	if (isParamsInvalid(params)) {
		messageClient(`/connecttime <player name/id>`, client, syntaxMessageColour);
		return false;
	}

	let tempClient = getClientFromParams(params);

	if (!tempClient) {
		messageClient(`That player doesn't exist!`, client, errorMessageColour);
		return false;
	}

	message(
		`${tempClient.name} has been connected for ${getTimeDifferenceDisplay(new Date().getTime(), tempClient.getData(`sb.p.connecttime`))}`,
		gameAnnounceColours[serverGame]
	);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("god", function (command, params, client) {
	// IMPORTANT: SECURITY. Without this check, any player can use /god to be invincible.
	if (!client.administrator) {
		messageClient(`You need to be an admin to use this command!`, client, errorMessageColour);
		return false;
	}

	triggerNetworkEvent("sb.p.god", client);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.walkstyle`, function (client, walkStyle) {
	if (client.player == null) {
		return false;
	}
	// GTA IV uses anim group names, the others use IDs
	client.player.setData(`v.walkStyle`, (isNaN(walkStyle)) ? walkStyle : Number(walkStyle), true);
	triggerNetworkEvent(`v.data`, null, client.player.id, `v.walkStyle`);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.helmet`, function (client, helmetState) {
	if (client.player == null) {
		return false;
	}
	client.player.setData(`v.helmet`, helmetState, true);
	triggerNetworkEvent(`v.data`, null, client.player.id, `v.helmet`);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.lookat`, function (client, position) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.lookAt`, [position.x, position.y, position.z], true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.lookAt`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.lookAt`) != null) {
			ped.removeData(`v.lookAt`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.veh.enter`, function (client, vehicleID, driver) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.enterVehicle`, [vehicleID, driver], true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.enterVehicle`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.enterVehicle`) != null) {
			ped.removeData(`v.enterVehicle`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.fatness`, function (client, player, fatness) {
	triggerNetworkEvent(`sb.p.fatness`, null, player, fatness);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.walkStyle`, function (client, walkStyle) {
	if (client.player == null) {
		return false;
	}
	// GTA IV uses anim group names, the others use IDs
	client.player.setData(`v.walkStyle`, (isNaN(walkStyle)) ? walkStyle : Number(walkStyle), true);
	triggerNetworkEvent(`v.data`, null, client.player.id, `v.walkStyle`);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.carry`, function (client, model, x, y, z) {
	if (client.player == null) {
		return;
	}

	// v-fixes carries it (and puts it back when the player streams in)
	if (model == null) {
		if (client.player.getData(`v.carry`) != null) {
			client.player.removeData(`v.carry`);
			triggerNetworkEvent(`v.data`, null, client.player.id, `v.carry`);
		}
	} else {
		client.player.setData(`v.carry`, [model, x, y, z], true);
		triggerNetworkEvent(`v.data`, null, client.player.id, `v.carry`);
	}
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.anim`, function (client, animName) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.anim`, animName, true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.anim`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.anim`) != null) {
			ped.removeData(`v.anim`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.animstop`, function (client, animName) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	// true stops any animation
	ped.setData(`v.stopAnim`, (animName != null) ? animName : true, true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.stopAnim`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.stopAnim`) != null) {
			ped.removeData(`v.stopAnim`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.kill`, function (client) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.kill`, true, true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.kill`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.kill`) != null) {
			ped.removeData(`v.kill`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.revive`, function (client) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.revive`, true, true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.revive`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.revive`) != null) {
			ped.removeData(`v.revive`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.holster`, function (client) {
	if (client.player == null) {
		return false;
	}

	// Handled by v-fixes
	triggerNetworkEvent(`v.holsterWeapon`, null, client.player.id);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.dropgun`, function (client) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.dropWeapon`, true, true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.dropWeapon`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.dropWeapon`) != null) {
			ped.removeData(`v.dropWeapon`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.reload`, function (client) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.reloadWeapon`, true, true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.reloadWeapon`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.reloadWeapon`) != null) {
			ped.removeData(`v.reloadWeapon`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.nogun`, function (client) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;

	// So it isn't given back when the player streams in
	if (ped.getData(`v.weapon`) != null) {
		ped.removeData(`v.weapon`);
	}

	ped.setData(`v.clearWeapons`, true, true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.clearWeapons`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.clearWeapons`) != null) {
			ped.removeData(`v.clearWeapons`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.takegun`, function (client, weaponId) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.takeWeapon`, weaponId, true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.takeWeapon`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.takeWeapon`) != null) {
			ped.removeData(`v.takeWeapon`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.headvisible`, function (client, state) {
	if (client.player == null) {
		return false;
	}
	client.player.setData(`v.headVisible`, state, true);
	triggerNetworkEvent(`v.data`, null, client.player.id, `v.headVisible`);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.hat`, function (client, state) {
	if (client.player == null) {
		return false;
	}
	client.player.setData(`v.hatVisible`, state, true);
	triggerNetworkEvent(`v.data`, null, client.player.id, `v.hatVisible`);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.prop`, function (client, propertyId, value) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.property`, [propertyId, value], true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.property`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.property`) != null) {
			ped.removeData(`v.property`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.grenade`, function (client, position) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.throwGrenade`, [position.x, position.y, position.z], true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.throwGrenade`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.throwGrenade`) != null) {
			ped.removeData(`v.throwGrenade`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.p.breath`, function (client) {
	if (client.player == null) {
		return false;
	}

	let ped = client.player;
	ped.setData(`v.breath`, true, true);
	triggerNetworkEvent(`v.data`, null, ped.id, `v.breath`);
	setTimeout(function () {
		if (ped.id != -1 && ped.getData(`v.breath`) != null) {
			ped.removeData(`v.breath`);
		}
	}, actionDataRemoveDelay);
});

// ----------------------------------------------------------------------------
