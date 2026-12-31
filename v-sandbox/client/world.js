/**
 * @file world.js
 * @side client
 */

﻿// ----------------------------------------------------------------------------

addCommandHandler("time", function (command, params) {
	if (game.game == V_GAME_MAFIA_ONE) {
		message(`The /${command} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		if (game.game == V_GAME_MAFIA_TWO) {
			let timeOfDay = game.timeOfDay;
			message(`The time is currently ${makeReadableTime(Math.floor(timeOfDay), Math.floor((timeOfDay % 1) * 60))}`, gameAnnounceColour);
		} else {
			message(`The time is currently ${makeReadableTime(game.time.hour, game.time.minute)}`, gameAnnounceColour);
		}
		message(`To set the time, use /time <hour> [minute]`, syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let hour = Number(splitParams[0]) || 0;
	let minute = Number(splitParams[1]) || 0;

	if (hour < 0 || hour > 23) {
		message(`The hour must be between 0 and 23!`, errorMessageColour);
		return false;
	}

	if (minute < 0 || minute > 59) {
		message(`The minute must be between 0 and 59!`, errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.w.time", hour, minute);
	} else {
		// Mafia 2 has no game.time, just the hour of the day as a float
		if (game.game == V_GAME_MAFIA_TWO) {
			game.timeOfDay = hour + (minute / 60);
		} else {
			game.time.hour = hour;
			game.time.minute = minute;
		}
		message(`The time is now set to ${makeReadableTime(hour, minute)}`, gameAnnounceColour);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("garage", function (command, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${command} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let outputText = ``;

	let garageId = getGarageIdFromParams(params);
	if (!garageId) {
		message(`That garage doesn't exist!`, errorMessageColour);
		return false;
	}

	if (isGarageClosed(garageId)) {
		triggerNetworkEvent("sb.w.garage", garageId, true);
		outputText = `opened the ${getGarageNameFromId(garageId, game.game)} garage in ${String(getGarageLocationFromId(garageId, game.game))}`;
		outputSandboxMessage(outputText);
	} else {
		triggerNetworkEvent("sb.w.garage", garageId, false);
		outputText = `closed the ${getGarageNameFromId(garageId, game.game)} garage in ${String(getGarageLocationFromId(garageId, game.game))}`;
		outputSandboxMessage(outputText);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("gamespeed", function (command, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${command} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`The current game speed is: ${game.gameSpeed}`, gameAnnounceColour);
		message(`To set the game speed, use /${command} <speed>`, syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let gameSpeed = Number(splitParams[0]) || 0;

	if (gameSpeed < 0) {
		message(`The game speed cannot be negative!`, errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.w.gamespeed", gameSpeed);
	} else {
		game.gameSpeed = gameSpeed;
		message(`Game speed has been set to ${gameSpeed}`, gameAnnounceColour);
	}

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("planes", function (command, params) {
	if (game.game == V_GAME_GTA_IV) {
		message(`The /${command} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Airplanes are currently turned ${getOnOffText(planesEnabled[game.game])}`, gameAnnounceColour);
		if (game.game == V_GAME_GTA_VC) {
			message(`To turn airplanes on or off, use /${command} <state 1/0>`, syntaxMessageColour);
		}
		return false;
	}

	let splitParams = params.split(" ");
	let planesState = Number(splitParams[0]);

	if (isConnected) {
		triggerNetworkEvent("sb.w.planes", !!planesState);
	} else {
		planesEnabled[game.game] = !!planesState;
		setPlanesEnabled(planesEnabled[game.game]);
		message(`Planes have been turned ${getOnOffText(planesEnabled[game.game])}`, gameAnnounceColour);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("trains", function (command, params) {
	//if(game.game == V_GAME_GTA_IV) {
	//	message(`The /${command} command is not available on this game!`, errorMessageColour);
	//	return false;
	//}

	if (isParamsInvalid(params)) {
		message(`Trains are currently turned ${getOnOffText(trainsEnabled[game.game])
			} `, gameAnnounceColour);
		if (game.game != V_GAME_GTA_VC) {
			message(`To turn trains on or off, use / ${command} <state 1 / 0 > `, syntaxMessageColour);
		} else {
			message(`Trains cannot be enabled in Vice City(they don't exist!)`, syntaxMessageColour);
		}
		return false;
	}

	let splitParams = params.split(" ");
	let trainsState = Number(splitParams[0]) || 0;

	if (isConnected) {
		triggerNetworkEvent("sb.w.trains", !!trainsState);
	} else {
		trainsEnabled[game.game] = !!trainsState;
		setTrainsEnabled(trainsEnabled[game.game]);
		message("Trains have been turned " + getOnOffText(trainsEnabled[game.game]), gameAnnounceColour);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("traffic", function (command, params) {
	//if(game.game == V_GAME_GTA_IV) {
	//	message(`The /${command} command is not available on this game!`, errorMessageColour);
	//	return false;
	//}

	if (isParamsInvalid(params)) {
		message(`Traffic is currently turned ${getOnOffText(trafficEnabled[game.game])}`, gameAnnounceColour);
		message(`To turn traffic on or off, use /${command} <state 1/0>`, syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let trafficState = Number(splitParams[0]) || 0;

	if (isConnected) {
		triggerNetworkEvent("sb.w.traffic", !!trafficState);
	} else {
		trafficEnabled[game.game] = !!trafficState;
		if (game.game != V_GAME_MAFIA_TWO) {
			game.setTrafficEnabled(trafficEnabled[game.game]);
		}
		message(`Traffic has been turned ${getOnOffText(trafficEnabled[game.game])}`, gameAnnounceColour);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("civilians", function (command, params) {
	//if(game.game == V_GAME_GTA_IV) {
	//	message(`The /${command} command is not available on this game!`, errorMessageColour);
	//	return false;
	//}

	if (isParamsInvalid(params)) {
		message(`Civilians are currently turned ${getOnOffText(civiliansEnabled[game.game])}`, gameAnnounceColour);
		message(`To turn civilians on or off, use /${command} <state 1/0>`, syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let civiliansState = Number(splitParams[0]) || 0;

	if (isConnected) {
		triggerNetworkEvent("sb.w.civilians", !!civiliansState);
	} else {
		civiliansEnabled[game.game] = !!civiliansState;
		if (game.game == V_GAME_MAFIA_TWO) {
			game.setAmbientPedsEnabled(civiliansEnabled[game.game]);
		} else if (game.game != V_GAME_MAFIA_ONE) {
			game.setCiviliansEnabled(civiliansEnabled[game.game]);
		}
		message(`Civilians have been turned ${getOnOffText(civiliansEnabled[game.game])}`, gameAnnounceColour);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("civdensity", function (command, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${command} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message(`The /${command} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Civilian density is currently " + String(game.civilianDensity), gameAnnounceColour);
		message("To set the civilian density, use /" + String(command) + " <amount>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let civilianDensity = Number(splitParams[0]) || game.civilianDensity;

	if (isConnected) {
		triggerNetworkEvent("sb.w.civiliandensity", civilianDensity);
	} else {
		civilianDensity[game.game] = civilianDensity;
		game.pedDensity = civilianDensity;
		message("Civilian density has been set to " + String(civilianDensity), gameAnnounceColour);
	}
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("trafficdensity", function (command, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${command} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message(`The /${command} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Traffic density is currently " + String(game.civilianDensity), gameAnnounceColour);
		message("To set the traffic density, use /" + String(command) + " <amount>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let trafficDensity = Number(splitParams[0]) || game.trafficDensity;

	if (isConnected) {
		triggerNetworkEvent("sb.w.trafficdensity", trafficDensity);
	} else {
		civilianDensity[game.game] = trafficDensity;
		game.civilianDensity = trafficDensity;
		message(`Traffic density has been set to ${trafficDensity}`, gameAnnounceColour);
	}
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.gamespeed", function (gameSpeed) {
	game.gameSpeed = gameSpeed;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.civilians", function (state) {
	if (game.game == V_GAME_GTA_IV) {
		return false;
	}

	if (game.game == V_GAME_MAFIA_TWO) {
		game.setAmbientPedsEnabled(state);
	}

	//if(game.game < V_GAME_GTA_SA) {
	//	civiliansEnabled[game.game] = state;
	//	game.setCiviliansEnabled(state);
	//}

	if (!state) {
		getPeds().forEach(function (ped) {
			if (ped.isLocal && ped.isType(ELEMENT_CIVILIAN)) {
				destroyElement(ped);
			}
		});
	}
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.traffic", function (state) {
	if (game.game == V_GAME_GTA_IV) {
		return false;
	}

	if (game.game == V_GAME_MAFIA_ONE) {
		game.setTrafficEnabled(state);
	}

	//if(game.game < V_GAME_GTA_SA) {
	//	trafficEnabled[game.game] = state;
	//	game.setTrafficEnabled(state);
	//}

	if (!state) {
		getVehicles().forEach(function (vehicle) {
			if (vehicle.isLocal) {
				destroyElement(vehicle);
			}
		});
	}
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.trains", function (state) {
	game.setTrainsEnabled(state);
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.minutedur", function (minuteDuration) {
	if (game.game == V_GAME_GTA_IV) {
		return false;
	}

	timeMinuteDuration[game.game] = minuteDuration;
	game.time.minuteDuration = minuteDuration;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.garage", function (garageId, state) {
	if (state) {
		openGarage(garageId);
	} else {
		closeGarage(garageId);
	}
});

// ----------------------------------------------------------------------------

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.time", function (hour, minute) {
	// Mafia 2 has no game.time, just the hour of the day as a float
	if (game.game == V_GAME_MAFIA_TWO) {
		game.timeOfDay = hour + (minute / 60);
	} else {
		game.time.hour = hour;
		game.time.minute = minute;
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("door", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let splitParams = (isParamsInvalid(params)) ? [] : params.split(" ");
	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message(`Command: /${cmdName} <door name> <state> [1/0] [1/0]`, syntaxMessageColour);
		return false;
	}

	let doorName = splitParams[0];
	let state = Number(splitParams[1]);
	let flag1 = !!(Number(splitParams[2]) || 0);
	let flag2 = !!(Number(splitParams[3]) || 0);

	if (isConnected) {
		triggerNetworkEvent("sb.w.door", doorName, state, flag1, flag2);
	} else {
		game.setDoorState(doorName, state, flag1, flag2);
	}

	outputSandboxMessage(`set the state of door ${doorName} to ${state} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.door", function (doorName, state, flag1, flag2) {
	game.setDoorState(doorName, state, flag1, flag2);
});

// ----------------------------------------------------------------------------

addCommandHandler("doorangle", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let splitParams = (isParamsInvalid(params)) ? [] : params.split(" ");
	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message(`Command: /${cmdName} <door name> <angle>`, syntaxMessageColour);
		return false;
	}

	let doorName = splitParams[0];
	let angle = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.w.doorangle", doorName, angle);
	} else {
		game.setDoorOpenAngle(doorName, angle);
	}

	outputSandboxMessage(`set the open angle of door ${doorName} to ${angle} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.doorangle", function (doorName, angle) {
	game.setDoorOpenAngle(doorName, angle);
});

// ----------------------------------------------------------------------------

addCommandHandler("bridge", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let splitParams = (isParamsInvalid(params)) ? [] : params.split(" ");
	if (splitParams.length < 2) {
		message(`Command: /${cmdName} <bridge name> <1/0>`, syntaxMessageColour);
		return false;
	}

	let bridgeName = splitParams[0];
	let state = !!(Number(splitParams[1]) || 0);

	if (isConnected) {
		triggerNetworkEvent("sb.w.bridge", bridgeName, state);
	} else {
		game.setBridgeState(bridgeName, state);
	}

	outputSandboxMessage(`turned bridge ${bridgeName} ${getOnOffText(state)} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.bridge", function (bridgeName, state) {
	game.setBridgeState(bridgeName, state);
});

// ----------------------------------------------------------------------------

addCommandHandler("actor_state", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let splitParams = (isParamsInvalid(params)) ? [] : params.split(" ");
	if (splitParams.length < 2) {
		message(`Command: /${cmdName} <actor name> <1/0>`, syntaxMessageColour);
		return false;
	}

	let actorName = splitParams[0];
	let state = !!(Number(splitParams[1]) || 0);

	if (isConnected) {
		triggerNetworkEvent("sb.w.actorstate", actorName, state);
	} else {
		game.setActorState(actorName, state);
	}

	outputSandboxMessage(`turned actor ${actorName} ${getOnOffText(state)} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.actorstate", function (actorName, state) {
	game.setActorState(actorName, state);
});

// ----------------------------------------------------------------------------

addCommandHandler("actor_actstate", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let splitParams = (isParamsInvalid(params)) ? [] : params.split(" ");
	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message(`Command: /${cmdName} <actor name> <state>`, syntaxMessageColour);
		return false;
	}

	let actorName = splitParams[0];
	let state = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.w.actoractstate", actorName, state);
	} else {
		game.setActorActState(actorName, state);
	}

	outputSandboxMessage(`set the act state of actor ${actorName} to ${state} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.actoractstate", function (actorName, state) {
	game.setActorActState(actorName, state);
});

// ----------------------------------------------------------------------------

addCommandHandler("actor_unload", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <actor name>`, syntaxMessageColour);
		return false;
	}

	let actorName = params.split(" ")[0];

	if (isConnected) {
		triggerNetworkEvent("sb.w.actorunload", actorName);
	} else {
		game.unloadActor(actorName);
	}

	outputSandboxMessage(`unloaded actor ${actorName} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.actorunload", function (actorName) {
	game.unloadActor(actorName);
});

// ----------------------------------------------------------------------------

addCommandHandler("weather", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <weather name>`, syntaxMessageColour);
		return false;
	}

	let weatherName = params.split(" ")[0];

	if (isConnected) {
		triggerNetworkEvent("sb.w.weather", weatherName);
	} else {
		game.setWeather(weatherName);
	}

	outputSandboxMessage(`set the weather to ${weatherName} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.weather", function (weatherName) {
	game.setWeather(weatherName);
});

// ----------------------------------------------------------------------------

addCommandHandler("citypart", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <streaming line>`, syntaxMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.w.citypart", params);
	} else {
		game.loadCityPart(params);
	}

	outputSandboxMessage(`loaded city part ${params} (using /${cmdName.toLowerCase()})`);
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.citypart", function (streamingLine) {
	game.loadCityPart(streamingLine);
});

// ----------------------------------------------------------------------------

addCommandHandler("fade", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let splitParams = (isParamsInvalid(params)) ? [] : params.split(" ");
	if (splitParams.length < 1 || (splitParams.length > 1 && isNaN(splitParams[1]))) {
		message(`Command: /${cmdName} <1 in/0 out> [time]`, syntaxMessageColour);
		return false;
	}

	let fadeIn = !!(Number(splitParams[0]) || 0);

	if (game.game == V_GAME_MAFIA_ONE) {
		if (splitParams.length > 1) {
			game.fadeCamera(fadeIn, Number(splitParams[1]));
		} else {
			game.fadeCamera(fadeIn);
		}
	} else {
		if (splitParams.length > 1) {
			game.fadeScreen(fadeIn, Number(splitParams[1]));
		} else {
			game.fadeScreen(fadeIn);
		}
	}

	message(`You faded the screen ${(fadeIn) ? "in" : "out"}`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("control", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <1/0>`, syntaxMessageColour);
		return false;
	}

	let state = !!(Number(params.split(" ")[0]) || 0);
	game.setPlayerControl(state);

	message(`You turned your controls ${getOnOffText(state)}`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("gamescript", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <lua code>`, syntaxMessageColour);
		return false;
	}

	game.runGameScript(params);

	message(`You ran a game script`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("reloadvehtables", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	game.reloadVehicleTables();

	message(`You reloaded the vehicle tables`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("reloadanim", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <animation>`, syntaxMessageColour);
		return false;
	}

	let animName = params.split(" ")[0];
	game.reloadAnimation(animName);

	message(`You reloaded animation ${animName}`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("winter", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`It is ${(game.winter) ? "" : "not "}winter`, gameAnnounceColour);
		message(`Command: /${cmdName} <1/0>`, syntaxMessageColour);
		return false;
	}

	let state = !!(Number(params) || 0);
	if (isConnected) {
		triggerNetworkEvent("sb.w.winter", state);
	} else {
		game.winter = state;
		message(`It is ${(state) ? "now" : "no longer"} winter`, gameAnnounceColour);
	}
	return true;
});

// ----------------------------------------------------------------------------

addNetworkHandler("sb.w.winter", function (state) {
	game.winter = state;
});

// ----------------------------------------------------------------------------

addCommandHandler("ambientpeds", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <1/0>`, syntaxMessageColour);
		return false;
	}

	let state = !!(Number(params) || 0);
	game.setAmbientPedsEnabled(state);
	message(`You turned ambient peds ${getOnOffText(state)}`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("explosion", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let splitParams = (isParamsInvalid(params)) ? [] : params.split(" ");
	let radius = Number(splitParams[0]) || 5.0;
	let force = Number(splitParams[1]) || 10.0;
	let position = getPosInFrontOfPos(localPlayer.position, localPlayer.heading, 10.0);

	if (isConnected) {
		triggerNetworkEvent("sb.w.explosion", position, radius, force);
	} else {
		game.createExplosion(position, radius, force);
	}

	outputSandboxMessage(`made an explosion in front of them (radius ${radius}, force ${force}) (using /${cmdName})`);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("map", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`The current map is ${game.mapName}`, gameAnnounceColour);
		message(`Command: /${cmdName} <map name>`, syntaxMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.w.map", params);
	} else {
		game.changeMap(params);
	}
	return true;
});

// ----------------------------------------------------------------------------

// Checks if there's nothing between your head and the point in front of you
addCommandHandler("los", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let distance = Number(params) || 10.0;
	let start = getPosAbovePos(localPlayer.position, 1.5);
	let end = getPosInFrontOfPos(start, localPlayer.heading, distance);
	let clear = game.isLineOfSightClear(start, end, true);

	message(`The line of sight ${distance} units in front of you is ${(clear) ? "clear" : "blocked"}`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("playsound", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message(`Command: /${cmdName} <sound name>`, syntaxMessageColour);
		return false;
	}

	let soundId = game.createSound(params);
	game.playSound(soundId);
	message(`Playing sound ${params} (ID ${soundId})`, gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("campos", function (cmdName, params) {
	let position = null;
	let lookAt = null;

	if (game.game == V_GAME_MAFIA_ONE) {
		position = game.camera.position;
		lookAt = game.camera.lookAtPosition;
	} else if (game.game == V_GAME_MAFIA_TWO) {
		position = game.getCameraPosition();
		lookAt = game.getCameraDirection();
	} else {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	message(`Camera position: ${position.x.toFixed(2)}, ${position.y.toFixed(2)}, ${position.z.toFixed(2)}`, gameAnnounceColour);
	message(
		`Camera ${(game.game == V_GAME_MAFIA_ONE) ? "looking at" : "direction"}: ${lookAt.x.toFixed(2)}, ${lookAt.y.toFixed(2)}, ${lookAt.z.toFixed(2)}`,
		gameAnnounceColour
	);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("cam_eyes", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	game.camera.lookFromEyes();
	message("The camera is now looking from your eyes. Use /cam_restore to put it back.", gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("cam_around", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params) || isNaN(params)) {
		message(`Command: /${cmdName} <value>`, syntaxMessageColour);
		return false;
	}

	game.camera.lookAround(Number(params));
	return true;
});

// ----------------------------------------------------------------------------

// Puts the camera up and behind you, looking at you
addCommandHandler("cam_lookat", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	let distance = Number(params) || 10.0;
	let position = getPosAbovePos(getPosBehindPos(localPlayer.position, localPlayer.heading, distance), distance / 2);

	game.setCameraLookAt(position, localPlayer.position, true);
	message("The camera is now looking at you. Use /cam_restore to put it back.", gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("cam_restore", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	game.restoreCamera(true);
	message("The camera has been restored", gameAnnounceColour);
	return true;
});

// ----------------------------------------------------------------------------
