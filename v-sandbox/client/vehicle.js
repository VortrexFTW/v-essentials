/**
 * @file vehicle.js
 * @side client
 * @see symbols/v-sandbox-client-vehicle.md for symbol and line-range map
 */

"use strict";

let lastVehicleSpawn = 0;

// ----------------------------------------------------------------------------

function spawnVehicleCommand(cmdName, params) {
	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <name or id>", syntaxMessageColour);
		return false;
	}

	let model = getVehicleModelFromParams(params, game.game);
	let heading = localPlayer.heading;
	let position = localPlayer.position;

	// IMPORTANT: Without this check, a wrong name fails on the model code below instead of showing a message.
	if (model == null) {
		message("Invalid vehicle model!", errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_III) {
		// Make sure boats only go in water!
		if (model.isBoat == true) {
			if (game.findGroundZForCoord(position.x, position.y) != 20) {
				message("You need to be next to water to spawn a boat!", errorMessageColour);
				return false;
			}
		}
	} else if (game.game == V_GAME_GTA_VC) {
		// Make sure boats only go in water!
		if (model.isBoat == true) {
			if (game.findGroundZForCoord(position.x, position.y) != 20) {
				message("You need to be next to water to spawn a boat or skimmer!", errorMessageColour);
				return false;
			}
		}
	}

	// Make sure it can be spawned
	// IMPORTANT: Some models crash the game or don't work. Without this check, players can spawn them. They're marked with
	// canBeSpawned: false in shared/util.js.
	if (!model.canBeSpawned) {
		message("That vehicle has been been disabled!", errorMessageColour);
		return false;
	}

	// Spawn protection
	let nearSpawn = getResources()
		.filter(resource => resource.isStarted && typeof resource.exports.vGetSpawns != "undefined")
		.some(resource => resource.exports.vGetSpawns().some(spawn => spawn.noVehicleSpawnRange >= localPlayer.position.distance(spawn.position)));
	if (nearSpawn) {
		message("Leave the spawn area first!", errorMessageColour);
		return false;
	}

	let thisVeh = false;
	if (game.game == V_GAME_GTA_IV) {
		thisVeh = createVehicle2(model.model, position, true);
		thisVeh.heading = heading;
		lastVehicleSpawn = getCurrentUnixTimestamp();
	} else {
		if (isConnected) {
			triggerNetworkEvent("sb.v.add", model.model, position, heading);
		} else {
			thisVeh = game.createVehicle(model.model, position, heading);
			//thisVeh.heading = heading;
		}
	}

	if (thisVeh == null) {
		message("The vehicle could not be added!", errorMessageColour);
		return false;
	}

	let outputText = `spawned ${(doesWordStartWithVowel(model.name)) ? "an" : "a"} ${model.name} (using /${cmdName})`;
	outputSandboxMessage(outputText);
	return true;
}
addCommandHandler("veh", spawnVehicleCommand);
addCommandHandler("vehicle", spawnVehicleCommand);
addCommandHandler("car", spawnVehicleCommand);
addCommandHandler("v", spawnVehicleCommand);
addCommandHandler("spawncar", spawnVehicleCommand);
addCommandHandler("spawnveh", spawnVehicleCommand);
addCommandHandler("addcar", spawnVehicleCommand);
addCommandHandler("addveh", spawnVehicleCommand);

// ----------------------------------------------------------------------------

addCommandHandler("veh_fix", function (cmdName, params) {
	if (isParamsInvalid(params)) {
		message("/veh_fix <vehicle>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.fix", getVehicleIdsArray(vehicles));
	} else {
		vehicles.forEach(function (vehicle) {
			if (vehicle == null) {
				return;
			}

			// Mafia 1 only has repair(), Mafia 2 has both, GTA only has fix()
			if (game.game == V_GAME_MAFIA_ONE) {
				vehicle.repair();
			} else {
				vehicle.fix();
			}
		});
	}

	if (vehicles.length > 1) {
		outputText = `repaired ${vehicles.length} vehicles (using /veh_fix)`;
	} else {
		outputText = `repaired ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (using /veh_fix)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

addCommandHandler("veh_explode", function (cmdName, params) {
	if (isParamsInvalid(params)) {
		message("/veh_explode <vehicle>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.explode", getVehicleIdsArray(vehicles));
	} else {
		vehicles.forEach(function (vehicle) {
			if (vehicle == null) {
				return;
			}

			if (game.game == V_GAME_MAFIA_ONE || game.game == V_GAME_MAFIA_TWO) {
				vehicle.explode();
			} else {
				vehicle.blow();
			}
		});
	}

	if (vehicles.length > 1) {
		outputText = `exploded ${vehicles.length} vehicles (using /veh_explode)`;
	} else {
		outputText = `exploded ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (using /veh_explode)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_delete", function (cmdName, params) {
	if (isParamsInvalid(params)) {
		message("/veh_delete <vehicle>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	// Need this before so the strings can be had
	if (vehicles.length > 1) {
		outputText = `deleted ${vehicles.length} vehicles`;
	} else {
		outputText = `deleted ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (using /veh_delete)`;
	}

	outputSandboxMessage(outputText);

	if (isConnected) {
		triggerNetworkEvent("sb.v.del", getVehicleIdsArray(vehicles));
	}

	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_siren", function (cmdName, params) {
	if (isParamsInvalid(params)) {
		message("Syntax: /veh_siren <vehicle> <0/1 siren state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let sirenState = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.siren", getVehicleIdsArray(vehicles), !!sirenState);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.siren = !!sirenState;
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicle's sirens ${(!!sirenState) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s siren ${(!!sirenState) ? "on" : "off"} (using /veh_siren)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_alarm", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Syntax: /veh_alarm <vehicle> <0/1 alarm state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let alarmState = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		if (game.game != V_GAME_GTA_IV) {
			triggerNetworkEvent("sb.v.alarm", getVehicleIdsArray(vehicles), !!alarmState);
		} else {
			vehicles.forEach(function (vehicle) {
				natives.setVehAlarm(vehicle, !!alarmState);
				natives.setVehAlarmDuration(vehicle, (!!alarmState == true) ? 99999999 : 0);
			});
		}
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setData("sb.v.alarm", !!alarmState);
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicle's alarms ${(!!alarmState) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s alarm ${(!!alarmState) ? "on" : "off"} (using /veh_alarm)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_upgrade", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Syntax: /veh_upgrade <vehicle> <upgrade id/name>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let upgradeId = getVehicleUpgradeIdFromParams(splitParams.slice(1).join(" "));

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (upgradeId == false) {
		message("That upgrade does not exist!", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.upgrade.add", getVehicleIdsArray(vehicles), Number(upgradeId));
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.addUpgrade(upgradeId);
		});
	}

	if (vehicles.length > 1) {
		outputText = `added ${vehicleUpgradeNames[Number(upgradeId)]} to ${vehicles.length} vehicles`;
	} else {
		outputText = `added ${vehicleUpgradeNames[Number(upgradeId)]} to ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (using /veh_upgrade)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_downgrade", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <upgrade id/name>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let upgradeId = getVehicleUpgradeIdFromParams(splitParams.slice(1).join(" "));

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (upgradeId == false) {
		message("That upgrade does not exist!", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.upgrade.del", getVehicleIdsArray(vehicles), upgradeId);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.removeUpgrade(upgradeId);
		});
	}

	if (vehicles.length > 1) {
		outputText = `removed ${vehicleUpgradeNames[upgradeId]} from ${vehicles.length} vehicles`;
	} else {
		outputText = `removed ${vehicleUpgradeNames[upgradeId]} from ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (using /veh_downgrade)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_paintjob", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <paintjob id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let paintJobId = splitParams[1] || 3;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.paintjob", getVehicleIdsArray(vehicles), Number(paintJobId));
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setPaintJob(paintJobId);
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's paintjobs to ID ${paintJobId}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s paintjob to ID ${paintJobId} (using /veh_paintjob)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_heading", function (cmdName, params) {
	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <heading>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let heading = splitParams[1] || 0.0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.heading", getVehicleIdsArray(vehicles), heading);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.heading = heading;
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's heading to ${heading}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s heading to ${heading} (using /veh_heading)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_pos", function (cmdName, params) {
	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <x> <y> <z>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let positionX = splitParams[1] || 0.0;
	let positionY = splitParams[2] || 0.0;
	let positionZ = splitParams[3] || 0.0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.position", getVehicleIdsArray(vehicles), positionX, positionY, positionZ);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.position = new Vec3(positionX, positionY, positionZ);
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's position to ${positionX}, ${positionY}, ${positionZ}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s position to ${positionX}, ${positionY}, ${positionZ} (using /veh_pos)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_lock", function (cmdName, params) {
	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let lockType = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.locked", getVehicleIdsArray(vehicles), lockType);
	} else {
		vehicles.forEach(function (vehicle) {
			if (game.game == V_GAME_MAFIA_ONE || game.game == V_GAME_MAFIA_TWO) {
				vehicle.locked = !!lockType;
			} else {
				vehicle.carLock = lockType;
			}
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's door locks to ${lockType}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s door locks to ${lockType} (using /veh_lock)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_engine", function (cmdName, params) {
	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let engineState = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.engine", getVehicleIdsArray(vehicles), !!engineState);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.engine = !!engineState;
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicle's engines ${(!!engineState) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s engine ${(!!engineState) ? "on" : "off"} (using /veh_engine)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_light", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <light id> <light state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let lightId = (Number(splitParams[1]) || 0);
	let lightState = (Number(splitParams[2]) || 0);

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.light", getVehicleIdsArray(vehicles), lightId, !!lightState);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setLightStatus(lightId, !!lightState);
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicle's ${vehicleLightNames[lightId]} lights ${(!!lightState) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s ${vehicleLightNames[lightId]} light ${(!!lightState) ? "on" : "off"} (using /veh_light)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_panel", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <panel id> <state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let panelId = Number(splitParams[1]) || 0;
	let panelState = Number(splitParams[2]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.panel", getVehicleIdsArray(vehicles), panelId, panelState);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setPanelStatus(panelId, panelState);
		});
	}

	if (vehicles.length > 1) {
		outputText = `changed ${vehicles.length} vehicle's ${vehiclePanelNames[panelId]} panel states to ${panelState}`;
	} else {
		outputText = `changed ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s ${vehiclePanelNames[panelId]} panel state to ${panelState} (using /veh_panel)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_door", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <door id> <state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let doorId = Number(splitParams[1]) || 0;
	let doorState = Number(splitParams[2]) || vehicles[i].getDoorStatus(doorId);

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.door", getVehicleIdsArray(vehicles), doorId, doorState);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setDoorStatus(doorId, doorState);
		});
	}

	if (vehicles.length > 1) {
		outputText = `${vehicleDoorStateActionNames[doorState].toLowerCase()} ${vehicles.length} vehicle's ${vehicleDoorNames[doorId]} door`;
	} else {
		outputText = `${vehicleDoorStateActionNames[doorState].toLowerCase()} ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s ${vehicleDoorNames[doorId]} door (using /veh_door)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_wheel", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <wheel id> <0/1/2 state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let wheelId = (Number(splitParams[1]) || 0);
	let wheelState = (Number(splitParams[2]) || 0);

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.wheel", getVehicleIdsArray(vehicles), wheelId, wheelState);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setWheelStatus(wheelId, doorState);
		});
	}

	if (vehicles.length > 1) {
		outputText = `${vehicleWheelStateActionNames[wheelState].toLowerCase()} ${vehicles.length} vehicle's ${vehicleWheelNames[wheelId]} wheels to ${vehicleWheelStateNames[wheelState].toLowerCase()}`;
	} else {
		outputText = `${vehicleWheelStateActionNames[wheelState].toLowerCase()} ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s ${vehicleWheelNames[wheelId]} wheel to ${vehicleWheelStateNames[wheelState].toLowerCase()} (using /veh_wheel)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_wheels", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <0/1/2 state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let wheelState = (Number(splitParams[1]) || 0);

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.wheels", getVehicleIdsArray(vehicles), wheelState);
	} else {
		vehicles.forEach(function (vehicle) {
			for (let i = 0; i < 4; i++) {
				vehicle.setWheelStatus(i, wheelState);
			}
		});
	}

	if (vehicles.length > 1) {
		outputText = `${vehicleWheelStateActionNames[wheelState].toLowerCase()} ${vehicles.length} vehicle's wheels`;
	} else {
		outputText = `${vehicleWheelStateActionNames[wheelState].toLowerCase()} ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s wheels (using /veh_wheels)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_doors", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let doorState = (Number(splitParams[1]) || 0);

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.doors", getVehicleIdsArray(vehicles), doorState);
	} else {
		vehicles.forEach(function (vehicle) {
			for (let i = 0; i < 4; i++) {
				vehicle.setDoorStatus(i, doorState);
			}
		});
	}

	if (vehicles.length > 1) {
		outputText = `${vehicleDoorStateActionNames[doorState].toLowerCase()} ${vehicles.length} vehicle's doors`;
	} else {
		outputText = `${vehicleDoorStateActionNames[doorState].toLowerCase()} ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s doors (using /veh_doors)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_god", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <0/1 god mode>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let godMode = (Number(splitParams[1]) || 1);

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.god", getVehicleIdsArray(vehicles), !!godMode);
	} else {
		vehicles.forEach(function (vehicle) {
			//vehicle.invincible = !!godMode;
			vehicle.setProofs(!!godMode, !!godMode, !!godMode, !!godMode, !!godMode);
		});
	}

	if (vehicles.length > 1) {
		outputText = `made ${vehicles.length} vehicle's ${(!!godMode) ? "invincible" : "not invincible"}`;
	} else {
		outputText = `made ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} ${(!!godMode) ? "invincible" : "not invincible"} (using /veh_god)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_syncer", function (cmdName, params) {
	if (!isConnected) {
		message("This command cannot be used offline!", errorMessageColour);
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <player name/id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let clientName = splitParams[1] || localClient.name;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	triggerNetworkEvent("sb.v.syncer", getVehicleIdsArray(vehicles), getClientFromName(clientName));

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's syncer to ${getClientFromName(clientName).name}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} syncer to ${getClientFromName(clientName).name} (using /veh_syncer)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_lights", function (cmdName, params) {
	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <0/1 light state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let lightState = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.lights", getVehicleIdsArray(vehicles), !!lightState);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.lights = !!lightState;
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicle's lights ${(!!lightState) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s lights ${(!!lightState) ? "on" : "off"} (using /veh_lights)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_taxilight", function (cmdName, params) {
	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <0/1 taxi light state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let taxiLightState = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.taxilight", getVehicleIdsArray(vehicles), !!taxiLightState);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.taxiLight = !!taxiLightState;
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicle's taxi lights ${(!!taxiLightState) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s taxi light ${(!!taxiLightState) ? "on" : "off"} (using /veh_taxilight)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_hazardlights", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <0/1 state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let hazardLightState = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.hazardlights", getVehicleIdsArray(vehicles), !!hazardLightState);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.hazardLights = !!hazardLightState;
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicle's hazard lights ${(!!hazardLightState) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s hazard light ${(!!hazardLightState) ? "on" : "off"} (using /veh_hazardlight)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_indicator", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <0/1 state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let indicatorLightState = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.indicatorlights", getVehicleIdsArray(vehicles), !!indicatorLightState);
	} else {
		vehicles.forEach(function (vehicle) {
			if (game.game == V_GAME_GTA_IV) {
				natives.setVehIndicatorlights(vehicle, !!indicatorLightState);
			}
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicle's indicator lights ${(!!indicatorLightState) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s indicator light ${(!!indicatorLightState) ? "on" : "off"} (using /veh_indicator)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_dirtlevel", function (cmdName, params) {
	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <dirt level>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let dirtLevel = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.dirtlevel", getVehicleIdsArray(vehicles), dirtLevel);
	} else {
		vehicles.forEach(function (vehicle) {
			if (game.game == V_GAME_MAFIA_TWO) {
				vehicle.dirt = dirtLevel;
			} else {
				vehicle.dirtLevel = dirtLevel;
			}
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's dirt levels to ${dirtLevel}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s dirt level to ${dirtLevel} (using /veh_dirtlevel)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_radio", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <radio station id> [seek]", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let radioStation = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.radio", getVehicleIdsArray(vehicles), radioStation);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.radioStation = radioStation;
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's radio stations to ${vehicleRadioStationNames[game.game][radioStation]}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s radio station to ${vehicleRadioStationNames[game.game][radioStation]} (using /veh_radio)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_mission", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <car mission id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let missionId = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.mission", getVehicleIdsArray(vehicles), missionId);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setCarMission(missionId);
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's missions to ${missionNames[game.game][missionId]}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s mission to ${missionNames[game.game][missionId]} (using /veh_mission)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_rgb", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <red> <blue> <green> <alpha>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let red = Number(splitParams[1]) || 0;
	let green = Number(splitParams[2]) || 0;
	let blue = Number(splitParams[3]) || 0;
	let alpha = Number(splitParams[4]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.colourrgb", getVehicleIdsArray(vehicles), red, green, blue, alpha);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setRGBColour(toColour(red, green, blue, alpha), toColour(red, green, blue, alpha));
		});
	}

	if (vehicles.length > 1) {
		outputText = `changed ${vehicles.length} vehicle's RGB colours to ${red}, ${green}, ${blue}, ${alpha}`;
	} else {
		outputText = `changed ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s RGB colours to ${red}, ${green}, ${blue}, ${alpha} (using /veh_rgb)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_colour1", function (cmdName, params) {
	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <colour id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let colourId = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.colour1", getVehicleIdsArray(vehicles), colourId);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.colour1 = colourId;
		});
	}

	if (vehicles.length > 1) {
		outputText = `changed ${vehicles.length} vehicle's primary colours to ${colourId}`;
	} else {
		outputText = `changed ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s primary colour to ${colourId} (using /veh_colour1)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_colour2", function (cmdName, params) {
	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <colour id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let colourId = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.colour2", getVehicleIdsArray(vehicles), colourId);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.colour2 = colourId;
		});
	}

	if (vehicles.length > 1) {
		outputText = `changed ${vehicles.length} vehicle's secondary colours to ${colourId}`;
	} else {
		outputText = `changed ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s secondary colour to ${colourId} (using /veh_colour2)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_colour3", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_III || game.game == V_GAME_GTA_VC || game.game == V_GAME_GTA_SA || game.game == V_GAME_GTA_UG) {
		message("Command: /" + String(cmdName) + " <vehicle> <colour id>", syntaxMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Syntax: /veh_colour3 <vehicle> <colour id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let colourId = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.colour3", getVehicleIdsArray(vehicles), colourId);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.colour3 = colourId;
		});
	}

	if (vehicles.length > 1) {
		outputText = `changed ${vehicles.length} vehicle's tertiary (third) colours to ${colourId}`;
	} else {
		outputText = `changed ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s tertiary (third) colour to ${colourId} (using /veh_colour3)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_colour4", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_III || game.game == V_GAME_GTA_VC || game.game == V_GAME_GTA_SA || game.game == V_GAME_GTA_UG) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <colour id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let colourId = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.colour4", getVehicleIdsArray(vehicles), colourId);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.colour4 = colourId;
		});
	}

	if (vehicles.length > 1) {
		outputText = `changed ${vehicles.length} vehicle's quaternary (fourth) colours to ${colourId}`;
	} else {
		outputText = `changed ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s quaternary (fourth) colour to ${colourId} (using /veh_colour4)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_collisions", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <0/1 state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let collisionState = Number(splitParams[1] || 1);

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.coll", getVehicleIdsArray(vehicles), !!collisionState);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.collisionsEnabled = !!collisionState;
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicle's collisions ${(collisionState) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s collisions ${(collisionState) ? "on" : "off"} (using /veh_collisions)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_cruisespeed", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <speed>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let cruiseSpeed = Number(splitParams[1]) || 14.0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.cruisespeed", getVehicleIdsArray(vehicles), cruiseSpeed);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setCarCruiseSpeed(cruiseSpeed);
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's cruise speed to ${cruiseSpeed} mph`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} cruise speed to  ${cruiseSpeed} mph (using /veh_cruisespeed)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_drivingstyle", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <style id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let drivingStyle = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.drivingstyle", getVehicleIdsArray(vehicles), drivingStyle);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setDrivingStyle(drivingStyle);
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's driving styles to ${drivingStyle}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s driving style to ${drivingStyle} (using /veh_drivingstyle)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_livery", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game != V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <livery id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let liveryId = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.livery", getVehicleIdsArray(vehicles), liveryId);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.livery = liveryId;
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's livery designs to ${liveryId}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s livery design to ${liveryId}`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_handling", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <handling index>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let handlingIndex = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.handling", getVehicleIdsArray(vehicles), handlingIndex);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.handlingIndex = handlingIndex;
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicle's handling indexes to ${handlingIndex}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s handling index to ${handlingIndex}`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_drivetopos", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <x> <y> <z>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let x = Number(splitParams[1]) || 0.0;
	let y = Number(splitParams[1]) || 0.0;
	let z = Number(splitParams[1]) || 0.0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.driveto", getVehicleIdsArray(vehicles), x, y, z);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.driveTo(x, y, z, 20.0);
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles drive to ${x}, ${y}, ${z}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} drive to ${x}, ${y}, ${z}`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_driveto", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <location name>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let locationName = splitParams.slice(1).join(" ");

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	let selectedLocation = false;
	for (let i in gameLocations[game.game]) {
		if (gameLocations[game.game][i][0].toLowerCase().indexOf(locationName.toLowerCase()) != -1) {
			selectedLocation = gameLocations[game.game][i];
		}
	}

	if (!selectedLocation) {
		message("Invalid location name!", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.driveto", getVehicleIdsArray(vehicles), selectedLocation[1][0], selectedLocation[1][1], selectedLocation[1][2]);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.driveTo(selectedLocation[1][0], selectedLocation[1][1], selectedLocation[1][2], 20.0);
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles to drive to ${selectedLocation[0]}`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} to drive to ${selectedLocation[0]}`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_scale", function (cmdName, params) {
	if (game.game == V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <scale>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let scale = Number(splitParams[1]) || 1.0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.scale", getVehicleIdsArray(vehicles), scale);
	} else {
		vehicles.forEach(function (vehicle) {
			// Applied by v-fixes
			vehicle.setData("v.scale", new Vec3(scale, scale, scale));
		});
	}

	if (vehicles.length > 1) {
		outputText = `changed ${vehicles.length} vehicle's scales to ${scale}`;
	} else {
		outputText = `changed ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s scale to ${scale}`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_wander", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (game.game == V_GAME_GTA_IV) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.wander", getVehicleIdsArray(vehicles));
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.carWanderRandomly();
		});
	}

	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles to drive around aimlessly when a ped driver is available.`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} to drive around aimlessly when a ped driver is available.`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_left", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let state = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.indicatorLeft", getVehicleIdsArray(vehicles), !!state);
	} else {
		vehicles.forEach(function (vehicle) {
			// Mafia 1 needs indicatorsEnabled on before the indicators show, Mafia 2 doesn't have it
			if (game.game == V_GAME_MAFIA_ONE) {
				vehicle.indicatorsEnabled = true;
			}
			vehicle.indicatorLeft = !!state;
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles left indicator ${(!!state) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} vehicles left indicator ${(!!state) ? "on" : "off"}`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_right", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let state = Number(splitParams[1]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.indicatorRight", getVehicleIdsArray(vehicles), !!state);
	} else {
		vehicles.forEach(function (vehicle) {
			// Mafia 1 needs indicatorsEnabled on before the indicators show, Mafia 2 doesn't have it
			if (game.game == V_GAME_MAFIA_ONE) {
				vehicle.indicatorsEnabled = true;
			}
			vehicle.indicatorRight = !!state;
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles right indicator ${(!!state) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} vehicle's right indicator ${(!!state) ? "on" : "off"}`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

/*
addCommandHandler("veh_lightflag", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]);
	let flag = Number(splitParams[1]) || 20;
	let state = Number(splitParams[2]) || 0;

	let outputText = ``;

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.lightFlag", getVehicleIdsArray(vehicles), flag, state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setLightFlags(vehicle.getLightsFlag())
		});
	}

	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles light flag ${flag} ${(!!state) ? "on" : "off"}`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} vehicle's light flag ${flag} ${(!!state) ? "on" : "off"}`;
	}

	outputSandboxMessage(outputText);
	return true;
});
*/

// ----------------------------------------------------------------------------

function getVehiclesFromParams(params = "") {
	let vehicles = getElementsByType(ELEMENT_VEHICLE);
	params = String(params);

	switch (params.toLowerCase()) {
		case "m":
		case "me":
		case "mine":
			return [localPlayer.vehicle];

		case "last":
		case "new":
		case "newest":
		case "l":
			return [vehicles[vehicles.length - 1]];

		case "n":
		case "c":
		case "closest":
		case "nearest":
			return [getClosestVehicle(localPlayer.position)];

		case "r":
		case "range":
		case "near":
		case "within":
			return getVehiclesInRange(localPlayer.position, 20.0);

		case "a":
		case "all":
			return getVehicles();

		case "r":
		case "random":
		case "any":
			return [getRandomVehicle()];

		default:
			if (isNaN(params)) {
				let peds = getPeds();
				for (let i in peds) {
					if (peds[i].name.toLowerCase().indexOf(params.toLowerCase()) != -1) {
						return [peds[i].vehicle];
					}
				}
			} else {
				if (typeof vehicles[Number(params)] != "undefined") {
					return [vehicles[Number(params)]];
				}
			}
			return [];
	}

	return false;
}

/*

function getVehiclesFromParams(params) {
	let parsedParams = parseParams(params);

	let vehicles = getVehicles();
	let selectedVehicles = [];

	parsedParams.forEach(function(parsedParam) {
		switch(parsedParam[0].toLowerCase()) {
			case "m":
			case "me":
			case "mine":
				selectedVehicles.push(localPlayer.vehicle);
				break;

			case "l":
				selectedVehicles.push(vehicles[vehicles.length-1]);
				break;

			case "c":
				selectedVehicles.push(getClosestVehicle(localPlayer.position));
				break;

			case "pr":
				selectedVehicles.push(getClosestVehicle(localPlayer.position));
				break;

			case "r":
				selectedVehicles.concat(getVehiclesInRange(localPlayer.position, parsedParam[1] || 20.0));
				break;

			case "a":
			case "all":
				selectedVehicles.concat(getVehicles());
				break;

			case "r":
			case "random":
			case "any":
				selectedVehicles.push(getRandomVehicle());
				break;

			case "p":
				let player = getPlayerFromParams(parsedParam[1]);
				if(player != null) {

				}
				break;

			default:
				break;
		}
	});

	return selectedVehicles;
}
*/

// ----------------------------------------------------------------------------

/*addEventHandler("OnKeyDown", function(event, keyCode, scanCode, mod) {

});*/

/*
addEventHandler("OnKeyUp", function(event, keyCode, scanCode, mod) {
	switch(keyCode) {
		case SDLK_g:
			if(localPlayer.vehicle == null) {
				let tempVehicle = getClosestVehicle(localPlayer.position);
				if(getDistance(localPlayer.position, tempVehicle.position) <= 6) {
					localPlayer.enterVehicle(tempVehicle, false);
				}
			}
			break;

		case SDLK_f:
			if(localPlayer.vehicle != null) {
				if(localPlayer.vehicle.getOccupant(1) == localPlayer || localPlayer.vehicle.getOccupant(2) == localPlayer || localPlayer.vehicle.getOccupant(3) == localPlayer) {
					localPlayer.exitVehicle();
				}
			}
			break;
	}
});
*/

// ----------------------------------------------------------------------------

addNetworkHandler("sb.v.del", function (vehicles) {
	vehicles.forEach(function (vehicle) {
		destroyElement(vehicle);
	});
});

// ----------------------------------------------------------------------------

function enterVehicle(vehicle, driver) {
	localPlayer.enterVehicle(vehicle, driver);
}

// ----------------------------------------------------------------------------

function getFirstEmptySeat(vehicle) {
	for (let i = 1; i < 4; i++) {
		if (vehicle.getOccupant(i) == null) {
			return i;
		}
	}
}

// ----------------------------------------------------------------------------

function createVehicle2(hash, position, sync) {
	if (natives.isModelInCdimage(hash)) {
		natives.requestModel(hash);
		natives.loadAllObjectsNow();
		return natives.createCar(hash, position, sync);
	}
}

// ----------------------------------------------------------------------------

function getVehicleIdsArray(vehicles) {
	let tempArray = [];
	for (let i in vehicles) {
		// Element IDs, so the server can set element data on them for v-fixes
		tempArray.push(vehicles[i].id);
	}
	return tempArray;
}

// ----------------------------------------------------------------------------

function getVehicleFromId(vehicleId) {
	return (game.game == V_GAME_GTA_IV) ? natives.getVehicleFromNetworkId(vehicleId) : getElementFromId(vehicleId);
}

// ----------------------------------------------------------------------------

addCommandHandler("veh_beacons", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.beacons", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			if (game.game == V_GAME_MAFIA_ONE) {
				vehicle.beacons = state;
			} else {
				vehicle.beacon = state;
			}
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' beacons ${(state) ? "on" : "off"} (using /veh_beacons)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s beacons ${(state) ? "on" : "off"} (using /veh_beacons)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_beaconleft", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.beaconLeft", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.beaconLeft = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' left beacon ${(state) ? "on" : "off"} (using /veh_beaconleft)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s left beacon ${(state) ? "on" : "off"} (using /veh_beaconleft)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_beaconright", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.beaconRight", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.beaconRight = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' right beacon ${(state) ? "on" : "off"} (using /veh_beaconright)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s right beacon ${(state) ? "on" : "off"} (using /veh_beaconright)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_indicators", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.indicatorsEnabled", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.indicatorsEnabled = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' indicators ${(state) ? "on" : "off"} (using /veh_indicators)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s indicators ${(state) ? "on" : "off"} (using /veh_indicators)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_autoindicators", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.autoIndicators", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.autoIndicators = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' automatic indicators ${(state) ? "on" : "off"} (using /veh_autoindicators)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s automatic indicators ${(state) ? "on" : "off"} (using /veh_autoindicators)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_brakelights", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.brakeLights", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.brakeLights = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' brake lights ${(state) ? "on" : "off"} (using /veh_brakelights)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s brake lights ${(state) ? "on" : "off"} (using /veh_brakelights)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_autobrakelights", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.autoBrakeLights", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.autoBrakeLights = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' automatic brake lights ${(state) ? "on" : "off"} (using /veh_autobrakelights)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s automatic brake lights ${(state) ? "on" : "off"} (using /veh_autobrakelights)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_reverselights", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.reverseLights", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.reverseLights = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' reverse lights ${(state) ? "on" : "off"} (using /veh_reverselights)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s reverse lights ${(state) ? "on" : "off"} (using /veh_reverselights)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_autoreverselights", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.autoReverseLights", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.autoReverseLights = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' automatic reverse lights ${(state) ? "on" : "off"} (using /veh_autoreverselights)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s automatic reverse lights ${(state) ? "on" : "off"} (using /veh_autoreverselights)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_projectors", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.projectors", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.projectors = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' projector lights ${(state) ? "on" : "off"} (using /veh_projectors)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s projector lights ${(state) ? "on" : "off"} (using /veh_projectors)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_headlights", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.headlights", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.headlights = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' headlights ${(state) ? "on" : "off"} (using /veh_headlights)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s headlights ${(state) ? "on" : "off"} (using /veh_headlights)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_roof", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.roof", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.roof = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' roof ${(state) ? "on" : "off"} (using /veh_roof)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s roof ${(state) ? "on" : "off"} (using /veh_roof)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_hood", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.hood", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.hood = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' hood ${(state) ? "on" : "off"} (using /veh_hood)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s hood ${(state) ? "on" : "off"} (using /veh_hood)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_trunk", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.trunk", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.trunk = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' trunk ${(state) ? "on" : "off"} (using /veh_trunk)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s trunk ${(state) ? "on" : "off"} (using /veh_trunk)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_wipers", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.wipers", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.wipers = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' wipers ${(state) ? "on" : "off"} (using /veh_wipers)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s wipers ${(state) ? "on" : "off"} (using /veh_wipers)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_horn", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);
	let state = !!(Number(splitParams[1]) || 0);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (isConnected) {
		triggerNetworkEvent("sb.v.horn", getVehicleIdsArray(vehicles), state);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.horn = state;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `turned ${vehicles.length} vehicles' horn ${(state) ? "on" : "off"} (using /veh_horn)`;
	} else {
		outputText = `turned ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s horn ${(state) ? "on" : "off"} (using /veh_horn)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_mass", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <mass>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current mass: " + String(vehicles[0].handlingMass), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.handlingMass", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.handlingMass = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' mass to ${value} (using /veh_mass)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s mass to ${value} (using /veh_mass)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_enginepower", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <engine power>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current engine power: " + String(vehicles[0].handlingEnginePower), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.handlingEnginePower", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.handlingEnginePower = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' engine power to ${value} (using /veh_enginepower)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s engine power to ${value} (using /veh_enginepower)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_enginetorque", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <engine torque>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current engine torque: " + String(vehicles[0].handlingEngineTorque), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.handlingEngineTorque", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.handlingEngineTorque = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' engine torque to ${value} (using /veh_enginetorque)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s engine torque to ${value} (using /veh_enginetorque)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_gearcount", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <gear count>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current gear count: " + String(vehicles[0].handlingGearCount), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.handlingGearCount", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.handlingGearCount = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' gear count to ${value} (using /veh_gearcount)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s gear count to ${value} (using /veh_gearcount)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_brakes", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <brake efficiency>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current brake efficiency: " + String(vehicles[0].handlingBrakeEfficiency), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.handlingBrakeEfficiency", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.handlingBrakeEfficiency = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' brake efficiency to ${value} (using /veh_brakes)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s brake efficiency to ${value} (using /veh_brakes)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_handbrake", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <handbrake efficiency>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current handbrake efficiency: " + String(vehicles[0].handlingHandbrakeEfficiency), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.handlingHandbrakeEfficiency", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.handlingHandbrakeEfficiency = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' handbrake efficiency to ${value} (using /veh_handbrake)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s handbrake efficiency to ${value} (using /veh_handbrake)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_fueltank", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <fuel tank capacity>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current fuel tank capacity: " + String(vehicles[0].handlingFuelTankCapacity), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.handlingFuelTankCapacity", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.handlingFuelTankCapacity = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' fuel tank capacity to ${value} (using /veh_fueltank)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s fuel tank capacity to ${value} (using /veh_fueltank)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_fuelconsumption", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <fuel consumption>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current fuel consumption: " + String(vehicles[0].handlingFuelConsumption), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.handlingFuelConsumption", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.handlingFuelConsumption = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' fuel consumption to ${value} (using /veh_fuelconsumption)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s fuel consumption to ${value} (using /veh_fuelconsumption)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_fuel", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <fuel>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current fuel: " + String(vehicles[0].fuel), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.fuel", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.fuel = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' fuel to ${value} (using /veh_fuel)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s fuel to ${value} (using /veh_fuel)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_speedlimit", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <speed limit>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current speed limit: " + String(vehicles[0].speedLimit), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.speedLimit", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.speedLimit = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' speed limit to ${value} (using /veh_speedlimit)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s speed limit to ${value} (using /veh_speedlimit)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_gear", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <gear>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current gear: " + String(vehicles[0].gear), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.gear", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.gear = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' gear to ${value} (using /veh_gear)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s gear to ${value} (using /veh_gear)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_wheelangle", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <wheel angle>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current wheel angle: " + String(vehicles[0].wheelAngle), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.wheelAngle", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.wheelAngle = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' wheel angle to ${value} (using /veh_wheelangle)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s wheel angle to ${value} (using /veh_wheelangle)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_health", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <health>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current health: " + String(vehicles[0].health), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.health", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.health = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' health to ${value} (using /veh_health)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s health to ${value} (using /veh_health)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_enginehealth", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <engine health>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current engine health: " + String(vehicles[0].engineHealth), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.engineHealth", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.engineHealth = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' engine health to ${value} (using /veh_enginehealth)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s engine health to ${value} (using /veh_enginehealth)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_enginerpm", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <engine RPM>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current engine RPM: " + String(vehicles[0].engineRPM), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.engineRPM", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.engineRPM = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' engine RPM to ${value} (using /veh_enginerpm)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s engine RPM to ${value} (using /veh_enginerpm)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_alpha", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <alpha>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current alpha: " + String(vehicles[0].alpha), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.alpha", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.alpha = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' alpha to ${value} (using /veh_alpha)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s alpha to ${value} (using /veh_alpha)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_odometer", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <odometer>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current odometer: " + String(vehicles[0].odometer), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.odometer", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.odometer = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' odometer to ${value} (using /veh_odometer)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s odometer to ${value} (using /veh_odometer)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_enginedamage", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <engine damage>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current engine damage: " + String(vehicles[0].engineDamage), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.engineDamage", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.engineDamage = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' engine damage to ${value} (using /veh_enginedamage)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s engine damage to ${value} (using /veh_enginedamage)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_tuning", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <tuning level>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Current tuning level: " + String(vehicles[0].tuning), syntaxMessageColour);
		return false;
	}

	let value = Number(splitParams[1]);

	if (isConnected) {
		triggerNetworkEvent("sb.v.tuning", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.tuning = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' tuning level to ${value} (using /veh_tuning)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s tuning level to ${value} (using /veh_tuning)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_plate", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <license plate>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2) {
		message("Current license plate: " + String(vehicles[0].plate), syntaxMessageColour);
		return false;
	}

	let value = splitParams.slice(1).join(" ");

	if (isConnected) {
		triggerNetworkEvent("sb.v.plate", getVehicleIdsArray(vehicles), value);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.plate = value;
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' license plate to ${value} (using /veh_plate)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s license plate to ${value} (using /veh_plate)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_removetire", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <tire id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Command: /" + String(cmdName) + " <vehicle> <tire id>", syntaxMessageColour);
		return false;
	}

	let args = [Number(splitParams[1])];

	if (isConnected) {
		triggerNetworkEvent("sb.v.removeTire", getVehicleIdsArray(vehicles), args);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.removeTire(args[0]);
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `removed a tire from ${vehicles.length} vehicles (${args.join(", ")}) (using /veh_removetire)`;
	} else {
		outputText = `removed a tire from ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (${args.join(", ")}) (using /veh_removetire)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_removecomponent", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <component id>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Command: /" + String(cmdName) + " <vehicle> <component id>", syntaxMessageColour);
		return false;
	}

	let args = [Number(splitParams[1])];

	if (isConnected) {
		triggerNetworkEvent("sb.v.removeComponent", getVehicleIdsArray(vehicles), args);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.removeComponent(args[0]);
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `removed a component from ${vehicles.length} vehicles (${args.join(", ")}) (using /veh_removecomponent)`;
	} else {
		outputText = `removed a component from ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (${args.join(", ")}) (using /veh_removecomponent)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_sound", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Command: /" + String(cmdName) + " <vehicle> <1/0>", syntaxMessageColour);
		return false;
	}

	let args = [!!Number(splitParams[1])];

	if (isConnected) {
		triggerNetworkEvent("sb.v.setSoundEnabled", getVehicleIdsArray(vehicles), args);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setSoundEnabled(args[0]);
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `toggled the sound of ${vehicles.length} vehicles (${args.join(", ")}) (using /veh_sound)`;
	} else {
		outputText = `toggled the sound of ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (${args.join(", ")}) (using /veh_sound)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_actstate", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <state>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Command: /" + String(cmdName) + " <vehicle> <state>", syntaxMessageColour);
		return false;
	}

	let args = [Number(splitParams[1])];

	if (isConnected) {
		triggerNetworkEvent("sb.v.setActState", getVehicleIdsArray(vehicles), args);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setActState(args[0]);
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set the act state of ${vehicles.length} vehicles (${args.join(", ")}) (using /veh_actstate)`;
	} else {
		outputText = `set the act state of ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (${args.join(", ")}) (using /veh_actstate)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_gearsound", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	let args = [];

	if (isConnected) {
		triggerNetworkEvent("sb.v.playGearShiftSound", getVehicleIdsArray(vehicles), args);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.playGearShiftSound();
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `played a gear shift sound on ${vehicles.length} vehicles (using /veh_gearsound)`;
	} else {
		outputText = `played a gear shift sound on ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (using /veh_gearsound)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_customengine", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_ONE) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <value 1> <value 2> <value 3>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 4 || isNaN(splitParams[1]) || isNaN(splitParams[2]) || isNaN(splitParams[3])) {
		message("Command: /" + String(cmdName) + " <vehicle> <value 1> <value 2> <value 3>", syntaxMessageColour);
		return false;
	}

	let args = [Number(splitParams[1]), Number(splitParams[2]), Number(splitParams[3])];

	if (isConnected) {
		triggerNetworkEvent("sb.v.setCustomEngineValues", getVehicleIdsArray(vehicles), args);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setCustomEngineValues(args[0], args[1], args[2]);
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set custom engine values on ${vehicles.length} vehicles (${args.join(", ")}) (using /veh_customengine)`;
	} else {
		outputText = `set custom engine values on ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (${args.join(", ")}) (using /veh_customengine)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_window", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <window id> <1/0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 3 || isNaN(splitParams[1]) || isNaN(splitParams[2])) {
		message("Command: /" + String(cmdName) + " <vehicle> <window id> <1/0>", syntaxMessageColour);
		return false;
	}

	let args = [Number(splitParams[1]), !!Number(splitParams[2])];

	if (isConnected) {
		triggerNetworkEvent("sb.v.setWindowOpen", getVehicleIdsArray(vehicles), args);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setWindowOpen(args[0], args[1]);
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `opened or closed a window on ${vehicles.length} vehicles (${args.join(", ")}) (using /veh_window)`;
	} else {
		outputText = `opened or closed a window on ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (${args.join(", ")}) (using /veh_window)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_transparency", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <0.0-1.0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Command: /" + String(cmdName) + " <vehicle> <0.0-1.0>", syntaxMessageColour);
		return false;
	}

	let args = [Number(splitParams[1])];

	if (isConnected) {
		triggerNetworkEvent("sb.v.setTransparency", getVehicleIdsArray(vehicles), args);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setTransparency(args[0]);
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set the transparency of ${vehicles.length} vehicles (${args.join(", ")}) (using /veh_transparency)`;
	} else {
		outputText = `set the transparency of ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (${args.join(", ")}) (using /veh_transparency)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_parkbrake", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <0.0-1.0>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		message("Command: /" + String(cmdName) + " <vehicle> <0.0-1.0>", syntaxMessageColour);
		return false;
	}

	let args = [Number(splitParams[1])];

	if (isConnected) {
		triggerNetworkEvent("sb.v.setHandbrake", getVehicleIdsArray(vehicles), args);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setHandbrake(args[0]);
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set the handbrake of ${vehicles.length} vehicles (${args.join(", ")}) (using /veh_parkbrake)`;
	} else {
		outputText = `set the handbrake of ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (${args.join(", ")}) (using /veh_parkbrake)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_colours", function (cmdName, params) {
	if (game.game != V_GAME_MAFIA_TWO) {
		message("The /" + cmdName + " command is not available on this game!", errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <colour 1> <colour 2>", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 3 || isNaN(splitParams[1]) || isNaN(splitParams[2])) {
		message("Command: /" + String(cmdName) + " <vehicle> <colour 1> <colour 2>", syntaxMessageColour);
		return false;
	}

	let args = [Number(splitParams[1]), Number(splitParams[2])];

	if (isConnected) {
		triggerNetworkEvent("sb.v.setColours", getVehicleIdsArray(vehicles), args);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.setColours(args[0], args[1]);
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set the colours of ${vehicles.length} vehicles (${args.join(", ")}) (using /veh_colours)`;
	} else {
		outputText = `set the colours of ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name} (${args.join(", ")}) (using /veh_colours)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------

addCommandHandler("veh_headlightscale", function (cmdName, params) {
	if (thisGame == V_GAME_MAFIA_TWO) {
		message(`The /${cmdName} command is not available on this game!`, errorMessageColour);
		return false;
	}

	if (isParamsInvalid(params)) {
		message("Command: /" + String(cmdName) + " <vehicle> <x> [y] [z]", syntaxMessageColour);
		return false;
	}

	let splitParams = params.split(" ");
	let vehicles = getVehiclesFromParams(splitParams[0]).filter((vehicle) => vehicle != null);

	if (vehicles.length == 0) {
		message("No vehicles found! Use '/help vehicle' for information.", errorMessageColour);
		return false;
	}

	if (splitParams.length < 2 || isNaN(splitParams[1])) {
		let scale = vehicles[0].headlightScale;
		message("Current headlight scale: " + String(scale.x) + ", " + String(scale.y) + ", " + String(scale.z), syntaxMessageColour);
		return false;
	}

	// A single value scales all three axes
	let x = Number(splitParams[1]);
	let y = (splitParams.length > 2) ? Number(splitParams[2]) : x;
	let z = (splitParams.length > 3) ? Number(splitParams[3]) : x;

	if (isConnected) {
		triggerNetworkEvent("sb.v.headlightScale", getVehicleIdsArray(vehicles), x, y, z);
	} else {
		vehicles.forEach(function (vehicle) {
			vehicle.headlightScale = new Vec3(x, y, z);
		});
	}

	let outputText = ``;
	if (vehicles.length > 1) {
		outputText = `set ${vehicles.length} vehicles' headlight scale to ${x}, ${y}, ${z} (using /veh_headlightscale)`;
	} else {
		outputText = `set ${getProperVehiclePossessionText(splitParams[0])} ${(getVehicleModelFromParams(String(vehicles[0].modelIndex), game.game) || { name: String(vehicles[0].modelIndex) }).name}'s headlight scale to ${x}, ${y}, ${z} (using /veh_headlightscale)`;
	}

	outputSandboxMessage(outputText);
	return true;
});

// ----------------------------------------------------------------------------
