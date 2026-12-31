/**
 * @file player.js
 * @side client
 * @see symbols/v-sandbox-client-player.md for symbol and line-range map
 */

// ----------------------------------------------------------------------------

let godMode = false;
let warpIntoVehicle = -1;

// MafiaC
let mafiaGrenadeDistance = 10.0; // How far in front of you /grenade throws
let mafiaHUDAnnounceTime = 5.0; // How long /hud_announce text stays up
let mafiaHUDMessageColour = COLOUR_WHITE; // Colour of /hud_message text

// ----------------------------------------------------------------------------

addCommandHandler("skin", function (cmdName, params) {
	if (!params || params == "") {
		message("Syntax: /skin <name or id>", syntaxMessageColour);
		return false;
	}

	let skin = getSkinFromParams(params, game.game);

	if (skin == undefined) {
		message("That skin is invalid!", errorMessageColour);
		return false;
	}

	if (isConnected) {
		if (game.game == V_GAME_GTA_IV) {
			//natives.changePlayerModel(natives.getPlayerId(), skin.model);
			if (natives.isModelInCdimage(skin.model)) {
				natives.requestModel(skin.model);
				natives.loadAllObjectsNow();
				if (natives.hasModelLoaded(skin.model)) {
					natives.changePlayerModel(natives.getPlayerId(), skin.model);
				}
			}
		} else {
			triggerNetworkEvent("sb.p.skin", skin.model, localPlayer.position, localPlayer.heading);
		}
	} else {
		if (game.game == V_GAME_GTA_IV) {
			//natives.changePlayerModel(natives.getPlayerId(), skin.model);
			if (natives.isModelInCdimage(skin.model)) {
				natives.requestModel(skin.model);
				natives.loadAllObjectsNow();
				if (natives.hasModelLoaded(skin.model)) {
					natives.changePlayerModel(natives.getPlayerId(), skin.model);

					if (skin.isPolice) {
						natives.setPlayerAsCop(natives.getPlayerId(), true);
					} else {
						natives.setPlayerAsCop(natives.getPlayerId(), false);
					}
				}
			}
		} else {
			localPlayer.skin = skin.model;
		}
	}

	let outputText = `set their skin to ${skin.name} (using /skin)`;
	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("skintest", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game != V_GAME_GTA_IV) {
		return false;
	}

	let skinId = getSkinIdFromParams(params, game.game);

	if (!skinId) {
		message("That skin is invalid!", errorMessageColour);
		return false;
	}

	if (natives.isModelInCdimage(skinId)) {
		natives.requestModel(skinId);
		natives.loadAllObjectsNow();
		if (natives.hasModelLoaded(skinId)) {
			natives.changePlayerModel(natives.getPlayerId(), skinId);
		}
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("clothes", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (!params || params == "") {
		message("Syntax: /clothes <body part> <model> <texture>", syntaxMessageColour);
		message("Bodyparts are: head, upper, lower, hat", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let bodyPartName = splitParams[0] || "head";
	let model = Number(splitParams[1]) || 0;
	let texture = Number(splitParams[2]) || 0;

	let bodyPartType = 0;
	let bodyPartId = 0;
	let bodyPartNames = ["head", "upper body", "lower body", "hat/helmet"];

	switch (bodyPartName.toLowerCase()) {
		case "head":
			bodyPartName = "head";
			bodyPartType = 1;
			bodyPartId = 0;
			break;

		case "upper":
			bodyPartName = "upper";
			bodyPartType = 1;
			bodyPartId = 1;
			break;

		case "lower":
			bodyPartName = "lower";
			bodyPartType = 1;
			bodyPartId = 2;
			break;

		case "hat":
			bodyPartName = "hat/helmet";
			bodyPartType = 2;
			bodyPartId = 0;
			break;

		default:
			message("The body part must be: head, upper, lower, or hat", errorMessageColour);
			return false;
	}

	if (model < 0 || model > 2) {
		message("The model must be between 0 and 2!", errorMessageColour);
		return false;
	}

	if (texture < 0 || texture > 2) {
		message("The texture must be between 0 and 2!", errorMessageColour);
		return false;
	}

	if (bodyPartType == 1) {
		localPlayer.changeBodyPart(bodyPartId, model, texture);
	} else if (bodyPartType == 2) {
		natives.setCharPropIndex(localPlayer, bodyPartId, model);
	}

	let outputText = `changed their ${bodyPartName} to model ${model} and texture ${texture} (using /clothes)`;
	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("lookatveh", function (cmdName, params) {
	if (!params || params == "") {
		message("Syntax: /lookatveh <vehicle>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(params);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.p.lookat", vehicles[0].position);
	} else {
		t;
		localPlayer.lookAt(vehicles[0].position);
	}

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("scale", function (cmdName, params) {
	if (!params || params == "") {
		message("Syntax: /scale <scale>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let scaleFactor = (Number(splitParams[0])) || 0;

	if (isConnected && game.game < V_GAME_GTA_IV) {
		triggerNetworkEvent("sb.p.scale", localPlayer.id, scaleFactor);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("radio", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (!params || params == "") {
		message("Syntax: /radio <station id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let radioStationId = Number(splitParams[0]) || 0;

	game.forceRadioChannel(radioStationId);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("bikegod", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (!params || params == "") {
		message("Syntax: /bikegod <state 0/1>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let bikeGod = Number(splitParams[0]) || 0;

	localPlayer.canBeKnockedOffBike = !!bikeGod;

	let outputText = `${(!!bikeGod) ? "disabled" : "enabled"}} their bike fall-off. They can ${(!!bikeGod) ? "not" : "now"} be knocked off bikes (using /${cmdName.toLowerCase()})`;
	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("mission", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV || game.game == V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Syntax: /mission <mission id>", syntaxMessageColour);
		return false;
	}

	let missionId = getMissionIdFromParams(params, game.game);

	if (!missionId) {
		message("That mission doesn't exist!", errorMessageColour);
		return false;
	}

	localClient.setData("sb.p.mission", missionId);
	game.cancelMission(false);
	game.startMission(missionId);

	let outputText = `started mission ${missionNames[game.game][missionId]} (ID: ${missionId})`;
	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("lastseen", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	game.playSuspectLastSeen(localPlayer.position);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("endmission", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let failMission = Number(splitParams[0]) || 0;

	if (!game.onMission) {
		message("You are not doing a mission!", errorMessageColour);
		return false;
	}

	let missionId = localClient.getData("sb.p.mission");
	let outputText = `ended their mission (Status: ${(!!failMission) ? "passed" : "failed"})`;
	if (missionId != null) {
		outputText = `ended mission ${missionNames[game.game][missionId]} (ID: ${missionId}, Status: ${(!!failMission) ? "passed" : "failed"})`;
		localClient.removeData("sb.p.mission");
	}
	game.cancelMission(!!failMission);

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

function giveWeaponCommand(cmdName, params) {
	if (!params || params == "") {
		message("Syntax: /gun <name or id> <ammo>", syntaxMessageColour);
		return false;
	}

	let weapon = getWeaponFromParams(params, thisGame);

	if (weapon == undefined) {
		message("❗ Invalid weapon ID or name! Use /guns for a list", errorMessageColour);
		return false;
	}

	if (thisGame == V_GAME_MAFIA_ONE) {
		localPlayer.giveWeapon(weapon.id, weapon.clipAmmo, 99999, true);
	} else if (thisGame == V_GAME_MAFIA_TWO) {
		localPlayer.giveWeapon(weapon.id, 99999);
	} else {
		localPlayer.giveWeapon(weapon.id, 99999, true);
	}

	let outputText = `has been given a ${weapon.name} (using /gun)`;
	outputSandboxMessage(outputText);
	return true;
}
addCommandHandler("gun", giveWeaponCommand);
addCommandHandler("wep", giveWeaponCommand);
addCommandHandler("weapon", giveWeaponCommand);

// ----------------------------------------------------------------------------

addCommandHandler("stat", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (!params || params == "") {
		message("Syntax: /stat <stat id> <stat>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let statId = Number(splitParams[0]) || 0;
	let amount = Number(splitParams[1]) || 100;

	game.setGameStat(statId, amount);

	let outputText = `set their ${statId} stat to ${amount} (using /${cmdName.toLowerCase()})`;
	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("fatness", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (!params || params == "") {
		message("Syntax: /fatness <amount>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let amount = Number(splitParams[0]) || localPlayer.tommyFatness;

	if (isConnected && game.game < V_GAME_GTA_IV) {
		triggerNetworkEvent("sb.p.fatness", localPlayer, amount);
	} else {
		localPlayer.tommyFatness = amount;
	}

	let outputText = `set their ${statId} fatness to ${localPlayer.tommyFatness} (using /${cmdName.toLowerCase()})`;
	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("guns", function (cmdName, params) {
	if (game.game == V_GAME_GTA_III) {
		message("1: Bat, 2: Pistol, 3: Uzi, 4: Shotgun, 5: AK-47, 6: M16", gameAnnounceColour);
		message("7: Sniper Rifle, 8: Rocket Launcher, 9: Flame Thrower", gameAnnounceColour);
		message("10: Molotov Cocktail, 11: Grenade", gameAnnounceColour);
	} else if (game.game == V_GAME_MAFIA_ONE || game.game == V_GAME_MAFIA_TWO) {
		message(weapons[game.game].map((weapon) => `${weapon.id}: ${weapon.name}`).join(", "), gameAnnounceColour);
	} else {
		message("This command is only available on GTA III. Others games coming soon.", gameAnnounceColour);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("clear", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	game.messages.clear();
	for (let i = 0; i <= 20; i++) {
		message(" ", COLOUR_WHITE);
	}

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("input", function (cmdName, params) {
	if (params == "0") {
		game.setPlayerControl(false);
		message("Your controls have been locked.", gameAnnounceColour);
	} else if (params == "1") {
		game.setPlayerControl(true);
		message("Your controls have been restored.", gameAnnounceColour);
	} else {
		message("Please enter 1 or 0 for player controls!", errorMessageColour);
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("collisions", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let collisionState = Number(splitParams[0]) || 0;

	if (game.game == V_GAME_MAFIA_ONE) {
		localPlayer.setCollisionsEnabled(collisionState);
	} else {
		localPlayer.collisionsEnabled = !!collisionState;
	}

	let outputText = `has ${(!!collisionState) ? "enabled" : "disabled"} their player ped's collisions (using /${cmdName.toLowerCase()})`;
	outputSandboxMessage(outputText);
});

// ----------------------------------------------------------------------------

addCommandHandler("health", function (cmdName, params) {
	if (!params || params == "") {
		message("Your health is " + String(localPlayer.health), gameAnnounceColour);
	} else {
		// Mafia 2 humans have their own max health (720 for the player)
		let maxHealth = (game.game == V_GAME_MAFIA_TWO) ? localPlayer.maxHealth : 100;
		let health = Number(params) || maxHealth;

		if (health > maxHealth) {
			health = maxHealth;
		}

		localPlayer.health = health;

		let outputText = `has set their health to ${health} (using /health)`;
		outputSandboxMessage(outputText);
	}

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("money", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (!params || params == "") {
		message("Your have $" + String(localPlayer.money), gameAnnounceColour);
	} else {
		let cash = Number(params) || 100;

		if (cash > 99999999) {
			cash = 99999999;
		}

		localPlayer.money = cash;
		let outputText = `has set their cash (money) to ${cash} (using /money)`;
		outputSandboxMessage(outputText);
	}

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("interior", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	//if(game.game == V_GAME_GTA_III || game.game == V_GAME_GTA_IV) {
	//	message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
	//	return false;
	//}

	if (!params || params == "") {
		message("Your interior is " + String(cameraInterior), gameAnnounceColour);
	} else {
		let interior = Number(params) || 0;
		localPlayer.interior = interior;
		cameraInterior = interior;
		let outputText = `has set their interior to ${interior} (using /${cmdName.toLowerCase()})`;
		outputSandboxMessage(outputText);
	}

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("armour", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	//if(game.game == V_GAME_GTA_IV) {
	//	message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
	//	return false;
	//}

	if (!params || params == "") {
		message("Your armour is " + String(localPlayer.armour), gameAnnounceColour);
	} else {
		let armour = Number(params) || 100;

		if (armour > 100) {
			armour = 100;
		}

		//if(isConnected) {
		//	triggerNetworkEvent("sb.p.ar", localPlayer.id, armour);
		//}

		localPlayer.armour = armour;

		let outputText = `has set their armour to ${armour} (using /${cmdName.toLowerCase()})`;
		outputSandboxMessage(outputText);
	}

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("warpinveh", function (cmdName, params) {
	//if(game.game == V_GAME_GTA_IV) {
	//	message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
	//	return false;
	//}

	if (isParamsInvalid(params)) {
		message("Syntax: /civ_warpinveh <vehicle> <seat id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");

	let vehicles = getVehiclesFromParams(splitParams[0]);
	let seatID = Number(splitParams[1]) || 0;

	if (vehicles.length == 0) {
		message("No vehicles found!", errorMessageColour);
		return false;
	}

	localPlayer.warpIntoVehicle(vehicles[0], seatID);

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("warpinveh", function (cmdName, params) {
	//if(game.game == V_GAME_GTA_IV) {
	//	message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
	//	return false;
	//}

	if (isParamsInvalid(params)) {
		message("Syntax: /civ_warpinveh <vehicle> <seat id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");

	let vehicles = getVehiclesFromParams(splitParams[0]);
	let seatID = Number(splitParams[1]) || 0;

	if (vehicles.length == 0) {
		message("No vehicles found!", errorMessageColour);
		return false;
	}

	localPlayer.warpIntoVehicle(vehicles[0], seatID);

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("enterveh", function (cmdName, params) {
	//if(game.game == V_GAME_GTA_IV) {
	//	message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
	//	return false;
	//}

	if (isParamsInvalid(params)) {
		message("Syntax: /civ_enterveh <vehicle> <seat id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");

	let vehicles = getVehiclesFromParams(splitParams[0]);
	let driver = Number(splitParams[1]) || 0;

	if (vehicles.length == 0) {
		message("No vehicles found!", errorMessageColour);
		return false;
	}

	localPlayer.enterVehicle(vehicles[0], !!driver);

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("stars", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	//if(game.game == V_GAME_GTA_IV) {
	//	message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
	//	return false;
	//}

	if (!params || params == "") {
		message("Your wanted level is " + String(localPlayer.wantedLevel), gameAnnounceColour);
	} else {
		if (!isNaN(Number(params))) {
			if (Number(params) <= 0) {
				localPlayer.wantedLevel = 0;
			} else {
				if (Number(params) > 6) {
					localPlayer.wantedLevel = 6;
				} else {
					localPlayer.wantedLevel = Number(params) || localPlayer.wantedLevel + 1;
				}
			}

			let outputText = `has set their wanted level to ${params} (using /${cmdName.toLowerCase()})`;
			outputSandboxMessage(outputText);
		}
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("limb", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Syntax: /civ_warpinveh <vehicle> <seat id>", syntaxMessageColour);
		return false;
	}

	let bodyPartId = Number(params.split(" ")[0]) || 0;

	if (!isNaN(Number(params))) {
		if (bodyPartId < 0 || bodyPartId > pedComponents[game.game][bodyPartId].length) {
			message("That limb does not exist!", errorMessageColour);
		}

		triggerNetworkEvent("sb.p.limb", bodyPartId);

		let outputText = `removed their ${pedComponents[game.game][bodyPartId]} (using /${cmdName.toLowerCase()})`;
		outputSandboxMessage(outputText);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("walkstyle", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (!params || params == "") {
		message(`Your walk style is ${(game.game == V_GAME_GTA_IV) ? natives.getAnimGroupForChar(localPlayer) : localPlayer.walkStyle}`, gameAnnounceColour);
		return false;
	}

	if (!isConnected) {
		// We're NOT connected to a server, just set the local player's walk style
		if (game.game <= V_GAME_GTA_SA) {
			localPlayer.walkStyle = Number(params);
		} else if (game.game == V_GAME_GTA_IV) {
			natives.requestAnims(params);
			if (natives.hasAnimsLoaded(params)) {
				natives.setAnimGroupForChar(ped, params);
			}
		}
	} else {
		// We're connected to a server, tell the server to handle it
		triggerNetworkEvent("sb.p.walkstyle", params);
	}

	outputSandboxMessage(`has set their walk style to ${walkStyle} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("stamina", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_III || game.game == V_GAME_GTA_SA || game.game == V_GAME_GTA_UG || game.game == V_GAME_GTA_IV) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (!params || params == "") {
		message(`Your stamina is ${localPlayer.stamina}`, gameAnnounceColour);
	} else {
		let stamina = Number(params) || 0;
		localPlayer.stamina = stamina;
		let outputText = `has set their stamina to ${stamina} (using /${cmdName.toLowerCase()})`;
		outputSandboxMessage(outputText);
	}

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("helmet", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Syntax: /helmet <state 0/1>", syntaxMessageColour);
		return false;
	}

	let helmetState = Number(params) || 0;

	if (isConnected && game.game < V_GAME_GTA_IV) {
		triggerNetworkEvent("sb.p.helmet", !!helmetState);
	} else {
		if (!!helmetState) {
			localPlayer.giveHelmet();
		} else {
			localPlayer.removeHelmet(true, true, true);
		}
	}

	let outputText = ``;

	if (!!helmetState) {
		outputText = `put on their helmet (using /helmet)`;
	} else {
		t;
		outputText = `took off their helmet (using /helmet)`;
	}
	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("fr", function (cmdName, params) {
	let distance = Number(params) || 5;
	localPlayer.position = getPosInFrontOfPos(localPlayer.position, localPlayer.heading, distance);
	let outputText = `teleported forward ${distance} (using /${cmdName.toLowerCase()})`;
	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("ba", function (cmdName, params) {
	let distance = Number(params) || 5;
	localPlayer.position = getPosBehindPos(localPlayer.position, localPlayer.heading, distance);
	let outputText = `teleported backward ${distance} (using /${cmdName.toLowerCase()})`;
	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("up", function (cmdName, params) {
	let distance = Number(params) || 5;
	localPlayer.position = getPosAbovePos(localPlayer.position, localPlayer.heading, distance);
	let outputText = `teleported up ${distance} (using /${cmdName.toLowerCase()})`;
	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("dn", function (cmdName, params) {
	let distance = Number(params) || 5;
	localPlayer.position = getPosBelowPos(localPlayer.position, localPlayer.heading, distance);
	let outputText = `teleported down ${distance} (using /${cmdName.toLowerCase()})`;
	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("pos", function (cmdName, params) {
	if (!params) {
		params = "Your position";
	}
	let output = '["' + params + '", [' + localPlayer.position.x.toFixed(2) + ', ' + localPlayer.position.y.toFixed(2) + ', ' + localPlayer.position.z.toFixed(3) + '], ' + localPlayer.heading.toFixed(3) + ']';
	message(output.toString(), gameAnnounceColour);
	//console.log(output.toString());
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("vw", function (cmdName, params) {
	message("Your dimension (virtual world): " + localPlayer.dimension, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("int", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	message("Your interior: " + localPlayer.interior, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("gotoloc", function (cmdName, params) {
	for (let i in gameLocations[game.game]) {
		if (gameLocations[game.game][i][0].toLowerCase().indexOf(params.toLowerCase()) != -1) {
			if (localPlayer.vehicle) {
				localPlayer.vehicle.position = gameLocations[game.game][i][1];
			} else {
				localPlayer.position = gameLocations[game.game][i][1];
			}
			outputSandboxMessage(`teleported to ${gameLocations[game.game][i][0]} (Using /${cmdName.toLowerCase()})`);
			break;
		}
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("jail", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_III) {
		if (localClient.getData("jailed")) {
			localPlayer.position = new Vec3(340.64, -1130.53, 22.981);
			game.restoreCamera(false);
			localClient.removeData("jailed");
		} else {
			localPlayer.position = new Vec3(326.53, -1093.04, 25.981);
			game.setCameraLookAtEntity(new Vec3(331.59, -1090.24, 28.981), localPlayer, false);
			localClient.setData("jailed", 1);
		}
	} else if (game.game == V_GAME_GTA_VC) {

	} else if (game.game == V_GAME_GTA_SA) {

	}
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.p.goto", function (position) {
	if (localPlayer.vehicle != null) {
		localPlayer.vehicle.velocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.vehicle.turnVelocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.vehicle.position = position;
		//localPlayer.vehicle.interior = interior;
		//localPlayer.vehicle.dimension = dimension;
		//cameraInterior = interior;
	} else {
		localPlayer.velocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.turnVelocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.position = position;
		//localPlayer.interior = interior;
		//localPlayer.dimension = dimension;
		//cameraInterior = interior;
	}
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.p.gotoiv", function (clientIndex) {
	if (localPlayer.vehicle != null) {
		localPlayer.vehicle.velocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.vehicle.turnVelocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.vehicle.position = getClients()[clientIndex].player.position;
		//localPlayer.vehicle.interior = interior;
		//localPlayer.vehicle.dimension = dimension;
		//cameraInterior = interior;
	} else {
		localPlayer.velocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.turnVelocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.position = getClients()[clientIndex].player.position;
		//localPlayer.interior = interior;
		//localPlayer.dimension = dimension;
		//cameraInterior = interior;
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("gotopos", function (command, params) {
	let splitParams = params.split(" ");
	if (splitParams.length < 3) {
		message(`Syntax: /${command} <x> <y> <z>`, syntaxMessageColour);
		return false;
	}

	let positionX = Number(splitParams[0].replace(",", ""));
	let positionY = Number(splitParams[1].replace(",", ""));
	let positionZ = Number(splitParams[2].replace(",", ""));

	if (localPlayer.vehicle != null) {
		localPlayer.vehicle.velocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.vehicle.turnVelocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.vehicle.position = new Vec3(positionX, positionY, positionZ);
	} else {
		localPlayer.velocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.turnVelocity = new Vec3(0.0, 0.0, 0.0);
		localPlayer.position = new Vec3(positionX, positionY, positionZ);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("dance", function (command, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${command} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let danceA = "DNCE_M_A";
	let danceB = "DAN_LOOP_A";
	let danceC = "DNCE_M_D";
	natives.requestAnims("DANCING");
	//if(natives.haveAnimsLoaded("DANCING")) {
	natives.taskPlayAnimNonInterruptable(localPlayer, danceB, "DANCING", 16.0, 0, 1, 1, 0, -1);
	//}
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.p.skin", function (ped, skinId) {
	ped.skin = skinId;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.p.scale", function (playerId, scaleFactor) {
	let player = getElementFromId(playerId);
	scaleFactor = Number(scaleFactor);
	let playerMatrix = player.matrix;
	playerMatrix.setScale(new Vec3(scaleFactor, scaleFactor, scaleFactor));
	let playerPosition = player.position;
	player.matrix = playerMatrix;
	player.position = playerPosition;
	//console.log("Scale: " + String(scaleFactor));
});

// ----------------------------------------------------------------------------

//addNetworkHandler("sb.p.crouch", function(playerID, crouchState) {
//	getElementFromId(playerID).crouching = crouchState;
//});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.p.nametag", function (playerID, name, colour) {
	if (getElementFromId(playerID) != null) {
		game.setNameTag(getElementFromId(playerID), name, colour);
	}
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.p.warpintoveh", function (playerID, vehicleID, seatID) {
	getElementFromId(playerID).warpIntoVehicle(getElementFromId(vehicleID), seatID);
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.p.delplayer", function (player) {
	destroyElement(player);
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.p.fatness", function (player, fatness) {
	game.tommyFatness = fatness;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.p.god", function () {
	if (game.game == V_GAME_MAFIA_ONE) {
		message("God mode is not available on this game!", errorMessageColour);
		return false;
	}

	godMode = !godMode;
	if (game.game == V_GAME_MAFIA_TWO) {
		localPlayer.invulnerable = godMode;
	} else {
		localPlayer.invincible = godMode;
	}

	if (game.game == V_GAME_MAFIA_ONE || game.game == V_GAME_MAFIA_TWO) {
		// No proofs on Mafia
	} else if (game.game < V_GAME_GTA_IV) {
		localPlayer.setProofs(godMode, godMode, godMode, godMode, godMode);
	} else {
		natives.setCharProofs(localPlayer, godMode, godMode, godMode, godMode, godMode);
	}
	//triggerNetworkEvent("sb.p.god", localPlayer.id, godMode);

	let outputText = `You are ${(godMode) ? "now" : "no longer"} invincible`;
	message(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("singleplayer", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		game.shutdownAndLaunchSinglePlayerGame();
	}
});

// ----------------------------------------------------------------------------

setInterval(function () {
	// IMPORTANT: Sends this player's position to the server for /goto. Without it, /goto says the player isn't spawned.
	if (localPlayer != null) {
		if (isConnected) {
			triggerNetworkEvent("v.ivplr", localPlayer.position, localPlayer.heading);
		}
	}
}, playerPositionSendInterval);

// ----------------------------------------------------------------------------

addNetworkHandler("sb.warpInVehicle", function(vehicleId, seat) {
	let vehicle = getElementFromId(vehicleId);
	if (vehicle != null) {
		localPlayer.warpIntoVehicle(vehicleId, seat);
	} else {
		// IMPORTANT: The vehicle may not have reached this client yet, so its ID is kept until it streams in below. Without this, the
		// player isn't put in cars that have just been spawned.
		warpIntoVehicle = vehicleId;
	}
});

// ----------------------------------------------------------------------------

addEventHandler("OnElementStreamIn", function(event, element) {
	if (element.type == ELEMENT_VEHICLE) {
		if (warpIntoVehicle == element.id) {
			if (localPlayer.vehicle != element) {
				localPlayer.warpIntoVehicle(element, 0);
			}

			// IMPORTANT: Without this reset, the player is pulled into the same car every time it streams in again.
			warpIntoVehicle = -1;
		}
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("carry", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		let carriedObject = localPlayer.carriedObject;
		if (carriedObject != null) {
			message(`You are carrying ${carriedObject}`, gameAnnounceColour);
		}
		message(`Command: /${cmdName} <model/off> [offset x] [offset y] [offset z]`, syntaxMessageColour);
		return false;
	}

	// Older MafiaC clients don't have carryObject
	if (localPlayer == null || typeof localPlayer.carryObject != "function") {
		message(`Your MafiaC client doesn't support carrying objects (needs a build with ped.carryObject)`, errorMessageColour);
		return false;
	}

	// "<model|off> [x] [y] [z]". The model is null for "off".
	let splitParams = params.split(" ");
	let model = splitParams[0];
	if (["off", "none", "stop", "0"].indexOf(model.toLowerCase()) != -1) {
		model = null;
	}
	let x = Number(splitParams[1]) || 0.0;
	let y = Number(splitParams[2]) || 0.0;
	let z = Number(splitParams[3]) || 0.0;

	if (isConnected) {
		triggerNetworkEvent("sb.p.carry", model, x, y, z);
	} else {
		let carried = false;
		try {
			if (model == null) {
				localPlayer.stopCarryingObject();
				carried = true;
			} else {
				carried = localPlayer.carryObject(model, new Vec3(x, y, z));
			}
		} catch (error) {
			console.warn(`[${thisResource.name}] Couldn't set carried object on ped ${localPlayer.id}: ${error.message}`);
		}

		if (!carried) {
			message(`You can't carry that! (bad model, in a vehicle, or already carrying something of the game's)`, errorMessageColour);
			return false;
		}
	}

	outputSandboxMessage((model != null) ? `is now carrying ${model} (using /${cmdName.toLowerCase()})` : `stopped carrying (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

// Mafia 1 (MafiaC) HUD items. These are the game's own bits, so several can be OR'd together. The HUD is local to
// each player, so the commands only change your own. The server (or another resource) can change a player's with
// the sb.hud.item and sb.hud.night network events.
addCommandHandler("hud_item", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE || typeof HUDITEM_SPEEDOMETER == "undefined") {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let hudItems = {
		speedometer: HUDITEM_SPEEDOMETER,
		health: HUDITEM_HEALTH,
		timer: HUDITEM_TIMER,
		crosshair: HUDITEM_CROSSHAIR,
		compass: HUDITEM_COMPASS,
		lockpick: HUDITEM_LOCKPICK,
		map: HUDITEM_MAP,
		cardamage: HUDITEM_CARDAMAGE,
		refuel: HUDITEM_REFUEL,
		radar: HUDITEM_RADAR,
		ammo: HUDITEM_AMMO,
	};

	let itemNames = Object.keys(hudItems);
	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <item/all> [1/0]`, syntaxMessageColour);
		message(`Items: ${itemNames.join(", ")}`, syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let itemName = splitParams[0].toLowerCase();
	let items = 0;
	if (itemName == "all") {
		itemNames.forEach((name) => items |= hudItems[name]);
	} else if (typeof hudItems[itemName] != "undefined") {
		items = hudItems[itemName];
	} else {
		message(`That HUD item doesn't exist! Items: ${itemNames.join(", ")}`, errorMessageColour);
		return false;
	}

	if (splitParams.length < 2) {
		message(`HUD item ${itemName} is ${(game.hud.isItemVisible(items)) ? "visible" : "hidden"}`, gameAnnounceColour);
		return true;
	}

	let state = !!(Number(splitParams[1]) || 0);
	try {
		game.hud.setItemVisible(items, state);
		message(`HUD item ${itemName} is now ${(state) ? "visible" : "hidden"}`, gameAnnounceColour);
	} catch (error) {
		console.warn(`[${thisResource.name}] Couldn't set HUD item ${items} visibility: ${error.message}`);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("hud_night", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE || typeof game.hud.nightMode == "undefined") {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`The night HUD is ${(game.hud.nightMode) ? "on" : "off"}`, gameAnnounceColour);
		message(`Command: /${cmdName} <1/0>`, syntaxMessageColour);
		return false;
	}

	let state = !!(Number(params) || 0);
	try {
		game.hud.nightMode = state;
		message(`The night HUD is now ${(state) ? "on" : "off"}`, gameAnnounceColour);
	} catch (error) {
		console.warn(`[${thisResource.name}] Couldn't set night HUD: ${error.message}`);
	}
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.hud.item", function (items, state) {
	// IMPORTANT: This throws when the HUD isn't loaded yet (while a map loads, for example). Without the try/catch, that ends in a
	// script error.
	try {
		game.hud.setItemVisible(items, state);
	} catch (error) {
		console.warn(`[${thisResource.name}] Couldn't set HUD item ${items} visibility: ${error.message}`);
	}
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.hud.night", function (state) {
	try {
		game.hud.nightMode = state;
	} catch (error) {
		console.warn(`[${thisResource.name}] Couldn't set night HUD: ${error.message}`);
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("anim", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <animation>`, syntaxMessageColour);
		return false;
	}

	let animName = params.split(" ")[0];

	if (isConnected) {
		triggerNetworkEvent("sb.p.anim", animName);
	} else {
		localPlayer.playAnimation(animName);
	}

	outputSandboxMessage(`played animation ${animName} on themselves (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("anim_stop", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let animName = (isParamsInvalid(params)) ? null : params.split(" ")[0];

	if (isConnected) {
		triggerNetworkEvent("sb.p.animstop", animName);
	} else {
		if (animName != null) {
			localPlayer.stopAnimation(animName);
		} else {
			localPlayer.stopAnimation();
		}
	}

	outputSandboxMessage(`stopped their animation (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("kill", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.p.kill");
	} else {
		localPlayer.kill();
	}

	outputSandboxMessage(`killed themselves (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("revive", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.p.revive");
	} else {
		localPlayer.revive();
	}

	outputSandboxMessage(`revived themselves (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("holster", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.p.holster");
	} else {
		localPlayer.holsterWeapon();
	}

	outputSandboxMessage(`holstered their weapon (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("dropgun", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.p.dropgun");
	} else {
		localPlayer.dropWeapon();
	}

	outputSandboxMessage(`dropped their weapon (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("reload", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.p.reload");
	} else {
		localPlayer.reloadWeapon();
	}

	outputSandboxMessage(`reloaded their weapon (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("nogun", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.p.nogun");
	} else {
		localPlayer.clearWeapons();
	}

	outputSandboxMessage(`took all their weapons (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("takegun", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params) || isNaN(params.split(" ")[0])) {
		message(`Command: /${cmdName} <weapon id>`, syntaxMessageColour);
		return false;
	}

	let weaponId = Number(params.split(" ")[0]);

	if (isConnected) {
		triggerNetworkEvent("sb.p.takegun", weaponId);
	} else {
		localPlayer.takeWeapon(weaponId);
	}

	outputSandboxMessage(`took weapon ${weaponId} from themselves (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("headvisible", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <1/0>`, syntaxMessageColour);
		return false;
	}

	let state = !!(Number(params.split(" ")[0]) || 0);

	if (isConnected) {
		triggerNetworkEvent("sb.p.headvisible", state);
	} else {
		localPlayer.headVisible = state;
	}

	outputSandboxMessage(`turned their head ${getOnOffText(state)} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("hat", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <1/0>`, syntaxMessageColour);
		return false;
	}

	let state = !!(Number(params.split(" ")[0]) || 0);

	if (isConnected) {
		triggerNetworkEvent("sb.p.hat", state);
	} else {
		localPlayer.setHatVisible(state);
	}

	outputSandboxMessage(`turned their hat ${getOnOffText(state)} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("pedprop", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let splitParams = (isParamsInvalid(params)) ? [] : params.split(" ");
	if (splitParams.length < 2 || isNaN(splitParams[0]) || isNaN(splitParams[1])) {
		message(`Command: /${cmdName} <property id> <value>`, syntaxMessageColour);
		return false;
	}

	let propertyId = Number(splitParams[0]);
	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.p.prop", propertyId, value);
	} else {
		localPlayer.setProperty(propertyId, value);
	}

	outputSandboxMessage(`set their property ${propertyId} to ${value} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("grenade", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let position = getPosInFrontOfPos(localPlayer.position, localPlayer.heading, mafiaGrenadeDistance);

	if (isConnected) {
		triggerNetworkEvent("sb.p.grenade", position);
	} else {
		localPlayer.throwGrenade(position);
	}

	outputSandboxMessage(`threw a grenade (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("breath", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.p.breath");
	} else {
		localPlayer.breath();
	}

	outputSandboxMessage(`took a breath (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("hud_announce", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <text>`, syntaxMessageColour);
		return false;
	}

	game.hud.announce(params, mafiaHUDAnnounceTime);

	message(`You announced (using /${cmdName.toLowerCase()})`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("hud_message", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <text>`, syntaxMessageColour);
		return false;
	}

	game.hud.message(params, mafiaHUDMessageColour);

	message(`You showed a HUD message (using /${cmdName.toLowerCase()})`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("hud_map", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <1/0>`, syntaxMessageColour);
		return false;
	}

	let state = !!(Number(params.split(" ")[0]) || 0);
	game.hud.enableMap(state);

	message(`You turned the map ${getOnOffText(state)} (using /${cmdName.toLowerCase()})`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("hud_money", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <1/0>`, syntaxMessageColour);
		return false;
	}

	let state = !!(Number(params.split(" ")[0]) || 0);
	game.hud.enableMoney(state);

	message(`You turned the money display ${getOnOffText(state)} (using /${cmdName.toLowerCase()})`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("hud_setmoney", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params) || isNaN(params.split(" ")[0])) {
		message(`Command: /${cmdName} <amount>`, syntaxMessageColour);
		return false;
	}

	let amount = Number(params.split(" ")[0]);
	game.hud.setMoney(amount);

	message(`You set the money display to ${amount} (using /${cmdName.toLowerCase()})`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("hud_countdown", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params) || isNaN(params.split(" ")[0])) {
		message(`Command: /${cmdName} <flags>`, syntaxMessageColour);
		return false;
	}

	let flags = Number(params.split(" ")[0]);
	game.hud.showCountdown(flags);

	message(`You showed a countdown (using /${cmdName.toLowerCase()})`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("bone", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	// Bones are looked up by their frame name in the ped's model (e.g. neck, head)
	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <bone name> (e.g. neck, head)`, syntaxMessageColour);
		return false;
	}

	params = params.trim();
	let position = localPlayer.getBonePosition(params);
	if (position == null) {
		message(`Bone ${params} wasn't found`, errorMessageColour);
		return false;
	}

	message(`Bone ${params} is at ${position.x.toFixed(3)}, ${position.y.toFixed(3)}, ${position.z.toFixed(3)}`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------
