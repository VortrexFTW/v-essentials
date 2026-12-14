// ----------------------------------------------------------------------------

// Changes to vehicles are made by setting element data (v.* keys), which v-fixes applies on every client, both when
// it's set and when the vehicle streams in. One-off actions are removed again after actionDataRemoveDelay (config.js),
// so they aren't applied again on stream-in.

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.add`, function (client, model, position, heading) {
	let tempVehicle = game.createVehicle(model, position, heading);
	tempVehicle.heading = heading;
	//triggerNetworkEvent("sb.warpInVehicle", client, tempVehicle.id, 0);

	setTimeout(function () {
		// Element data must be serializable - a client object serializes to nothing and makes the receiving machine
		// reject the vehicle's whole create packet, so store the name instead.
		tempVehicle.setData(`sb.v.addedby`, client.name, false);
	}, 500);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.fix`, function (client, vehicleIds) {
	vehicleIds.forEach(function (vehicleId) {
		// Handled by v-fixes
		triggerNetworkEvent(`v.veh.repair`, null, vehicleId);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.explode`, function (client, vehicleIds) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.explode`, true, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.explode`) != null) {
				vehicle.removeData(`v.explode`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.del`, function (client, vehicles) {
	vehicles.forEach(function (vehicle) {
		destroyElement(vehicle);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.siren`, function (client, vehicleIds, sirenState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.siren = sirenState;
		}
		vehicle.setData(`v.siren`, sirenState, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.engine`, function (client, vehicleIds, engineState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.engine = engineState;
		}

		// v-fixes doesn't apply v.engine on Mafia 1, the engine is started/stopped from the server there
		if (server.game == V_GAME_MAFIA_ONE && typeof vehicle.setEngineState != "undefined") {
			vehicle.setEngineState(engineState, true);
		}
		vehicle.setData(`v.engine`, engineState, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.radio`, function (client, vehicleIds, radioStation) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.radioStation`, radioStation, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.lights`, function (client, vehicleIds, lightState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.lights = lightState;
		}
		vehicle.setData(`v.lights`, lightState, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.taxilight`, function (client, vehicleIds, taxiLightState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.taxiLight = taxiLightState;
		}
		vehicle.setData(`v.taxiLight`, taxiLightState, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.light`, function (client, vehicleIds, lightID, lightState) {
	triggerNetworkEvent(`sb.v.light`, null, vehicleIds, lightID, lightState);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.syncer`, function (client, vehicleIds, targetClient) {
	vehicleIds.forEach(function (vehicleId) {
		getElementFromId(vehicleId).setSyncer(targetClient.index, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.wheels`, function (client, vehicleIds, wheelState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		// -1 is all wheels
		vehicle.setData(`v.wheelStatus`, [-1, wheelState], true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.wheelStatus`) != null) {
				vehicle.removeData(`v.wheelStatus`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.upgrade.add`, function (client, vehicleIds, upgradeId) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		let upgrades = vehicle.getData(`v.upgrades`) || [];
		if (upgrades.indexOf(upgradeId) == -1) {
			upgrades.push(upgradeId);
		}
		vehicle.setData(`v.upgrades`, upgrades, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.upgrade.del`, function (client, vehicleIds, upgradeId) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		let upgrades = (vehicle.getData(`v.upgrades`) || []).filter((tempUpgradeId) => tempUpgradeId != upgradeId);
		if (upgrades.length > 0) {
			vehicle.setData(`v.upgrades`, upgrades, true);
		} else if (vehicle.getData(`v.upgrades`) != null) {
			vehicle.removeData(`v.upgrades`);
		}

		vehicle.setData(`v.removeUpgrade`, upgradeId, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.removeUpgrade`) != null) {
				vehicle.removeData(`v.removeUpgrade`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.paintjob`, function (client, vehicleIds, paintjobId) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		// v-fixes uses the livery as the paint job on GTA SA
		vehicle.setData(`v.livery`, paintjobId, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.doors`, function (client, vehicleIds, doorState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		// -1 is all doors
		vehicle.setData(`v.doorStatus`, [-1, doorState], true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.doorStatus`) != null) {
				vehicle.removeData(`v.doorStatus`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.mission`, function (client, vehicleIds, missionID) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.carMission`, missionID, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.carMission`) != null) {
				vehicle.removeData(`v.carMission`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.handling`, function (client, vehicleIds, handlingIndex) {
	triggerNetworkEvent(`sb.v.handling`, null, vehicleIds, handlingIndex);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.door`, function (client, vehicleIds, doorID, doorState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.doorStatus`, [doorID, doorState], true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.doorStatus`) != null) {
				vehicle.removeData(`v.doorStatus`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.wheel`, function (client, vehicleIds, wheelID, wheelState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.wheelStatus`, [wheelID, wheelState], true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.wheelStatus`) != null) {
				vehicle.removeData(`v.wheelStatus`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.alarm`, function (client, vehicleIds, alarmState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.alarm`, alarmState, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.horn`, function (client, vehicleIds, hornState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.horn`, hornState, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.health`, function (client, vehicleIds, health) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.health = health;
		}

		vehicle.setData(`v.health`, health, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.health`) != null) {
				vehicle.removeData(`v.health`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.colour1`, function (client, vehicleIds, colour1) {
	vehicleIds.forEach(function (vehicleId) {
		getElementFromId(vehicleId).colour1 = colour1;
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.colour2`, function (client, vehicleIds, colour2) {
	vehicleIds.forEach(function (vehicleId) {
		getElementFromId(vehicleId).colour2 = colour2;
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.colour3`, function (client, vehicleIds, colour3) {
	vehicleIds.forEach(function (vehicleId) {
		getElementFromId(vehicleId).colour3 = colour3;
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.colour4`, function (client, vehicleIds, colour4) {
	vehicleIds.forEach(function (vehicleId) {
		getElementFromId(vehicleId).colour4 = colour4;
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.colourrgb`, function (client, vehicleIds, red, green, blue, alpha) {
	let colour = toColour(red, green, blue, alpha);
	vehicleIds.forEach(function (vehicleId) {
		getElementFromId(vehicleId).setRGBColours(colour, colour);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.coll`, function (client, vehicleIds, collisionState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.collisions`, collisionState, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.locked`, function (client, vehicleIds, lockState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.locked = !!lockState;
		}
		vehicle.setData(`v.locked`, lockState, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.god`, function (client, vehicleIds, godMode) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.invincible`, godMode, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.cruisespeed`, function (client, vehicleIds, cruiseSpeed) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.cruiseSpeed`, cruiseSpeed, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.cruiseSpeed`) != null) {
				vehicle.removeData(`v.cruiseSpeed`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.petroltankhealth`, function (client, vehicleIds, petrolTankHealth) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.petrolTankHealth`, petrolTankHealth, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.petrolTankHealth`) != null) {
				vehicle.removeData(`v.petrolTankHealth`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.engineHealth`, function (client, vehicleIds, engineHealth) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.engineHealth = engineHealth;
		}

		// v-fixes stores engine damage, which is the inverse of engine health
		vehicle.setData(`v.engineDamage`, 1000 - engineHealth, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.enablegps`, function (client, vehicleIds) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.enableGPS`, true, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.enableGPS`) != null) {
				vehicle.removeData(`v.enableGPS`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.opentrunk`, function (client, vehicleIds) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.trunk`, true, true);
	});
});

// ----------------------------------------------------------------------------

// v-fixes applies it every frame (the game resets the vehicle's matrix)
addNetworkHandler(`sb.v.scale`, function (client, vehicleIds, scale) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (scale != 0) {
			vehicle.setData(`v.scale`, new Vec3(scale, scale, scale), true);
		} else if (vehicle.getData(`v.scale`) != null) {
			vehicle.removeData(`v.scale`);
		}
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.drivingstyle`, function (client, vehicleIds, drivingStyle) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.drivingStyle`, drivingStyle, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.drivingStyle`) != null) {
				vehicle.removeData(`v.drivingStyle`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.livery`, function (client, vehicleIds, livery) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.livery`, livery, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.dirtlevel`, function (client, vehicleIds, dirtLevel) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.dirt = dirtLevel;
		}
		vehicle.setData(`v.dirtLevel`, dirtLevel, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.hazardlights`, function (client, vehicleIds, hazardLightState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.hazardLights`, hazardLightState, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.indicatorlights`, function (client, vehicleIds, indicatorLightState) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.indicatorLights`, indicatorLightState, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.driveto`, function (client, vehicleIds, x, y, z) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.driveTo`, [x, y, z], true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.driveTo`) != null) {
				vehicle.removeData(`v.driveTo`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.position`, function (client, vehicleIds, x, y, z) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		// Only the syncer applies it (in v-fixes)
		vehicle.setData(`v.position`, new Vec3(x, y, z), true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.position`) != null) {
				vehicle.removeData(`v.position`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.heading`, function (client, vehicleIds, heading) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.heading`, heading, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.heading`) != null) {
				vehicle.removeData(`v.heading`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.wander`, function (client, vehicleIds) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.carWander`, true, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.carWander`) != null) {
				vehicle.removeData(`v.carWander`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.indicatorLeft`, function (client, vehicleIds, state) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.indicatorLeft = state;
		}
		vehicle.setData(`v.indicatorLeft`, state, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.indicatorRight`, function (client, vehicleIds, state) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.indicatorRight = state;
		}
		vehicle.setData(`v.indicatorRight`, state, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.beacons`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		// Synced from the server on Mafia 2, v-fixes applies it on Mafia 1
		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.beacon = value;
		} else {
			vehicle.setData(`v.beacons`, value, true);
		}
	});
});

// ----------------------------------------------------------------------------

// These all set a vehicle property of the same name as the key (without "v."), see v-fixes

addNetworkHandler(`sb.v.beaconLeft`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.beaconLeft`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.beaconRight`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.beaconRight`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.indicatorsEnabled`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.indicatorsEnabled`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.autoIndicators`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.autoIndicators`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.brakeLights`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.brakeLights`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.autoBrakeLights`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.autoBrakeLights`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.reverseLights`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.reverseLights`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.autoReverseLights`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.autoReverseLights`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.projectors`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.projectors`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.headlights`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.headlights`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.roof`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.roof`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.handlingMass`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.handlingMass`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.handlingEnginePower`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.handlingEnginePower`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.handlingEngineTorque`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.handlingEngineTorque`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.handlingGearCount`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.handlingGearCount`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.handlingBrakeEfficiency`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.handlingBrakeEfficiency`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.handlingHandbrakeEfficiency`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.handlingHandbrakeEfficiency`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.handlingFuelTankCapacity`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.handlingFuelTankCapacity`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.handlingFuelConsumption`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.handlingFuelConsumption`, value, true);
	});
});

// ----------------------------------------------------------------------------

// Changes while driving, so it's applied once instead of again on stream-in
addNetworkHandler(`sb.v.engineRPM`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.engineRPM`, value, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.engineRPM`) != null) {
				vehicle.removeData(`v.engineRPM`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.alpha`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.alpha`, value, true);
	});
});

// ----------------------------------------------------------------------------

// Changes while driving, so it's applied once instead of again on stream-in
addNetworkHandler(`sb.v.odometer`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.odometer`, value, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.odometer`) != null) {
				vehicle.removeData(`v.odometer`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.fuel`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.fuel = value;
		}
		vehicle.setData(`v.fuel`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.speedLimit`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.speedLimit = value;
		}
		vehicle.setData(`v.speedLimit`, value, true);
	});
});

// ----------------------------------------------------------------------------

// Changes while driving, so it's applied once instead of again on stream-in
addNetworkHandler(`sb.v.gear`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.gear = value;
		}

		vehicle.setData(`v.gear`, value, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.gear`) != null) {
				vehicle.removeData(`v.gear`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

// Changes while driving, so it's applied once instead of again on stream-in
addNetworkHandler(`sb.v.wheelAngle`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.wheelAngle = value;
		}

		vehicle.setData(`v.wheelAngle`, value, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.wheelAngle`) != null) {
				vehicle.removeData(`v.wheelAngle`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.hood`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.hood = value;
		}
		vehicle.setData(`v.hood`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.trunk`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.trunk = value;
		}
		vehicle.setData(`v.trunk`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.wipers`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.wipers = value;
		}
		vehicle.setData(`v.wipers`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.engineDamage`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.engineDamage`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.tuning`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.tuning = value;
		}
		vehicle.setData(`v.tuning`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.plate`, function (client, vehicleIds, value) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.plate = value;
		}
		vehicle.setData(`v.plate`, value, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.removeTire`, function (client, vehicleIds, args) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.removeTire`, args[0], true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.removeTire`) != null) {
				vehicle.removeData(`v.removeTire`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.removeComponent`, function (client, vehicleIds, args) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.removeComponent`, args[0], true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.removeComponent`) != null) {
				vehicle.removeData(`v.removeComponent`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.setSoundEnabled`, function (client, vehicleIds, args) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.soundEnabled`, args[0], true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.setActState`, function (client, vehicleIds, args) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.actState`, args[0], true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.actState`) != null) {
				vehicle.removeData(`v.actState`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.playGearShiftSound`, function (client, vehicleIds, args) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.gearShiftSound`, true, true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.gearShiftSound`) != null) {
				vehicle.removeData(`v.gearShiftSound`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.setCustomEngineValues`, function (client, vehicleIds, args) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.customEngineValues`, [args[0], args[1], args[2]], true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.setWindowOpen`, function (client, vehicleIds, args) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.windowOpen`, [args[0], args[1]], true);
		setTimeout(function () {
			if (vehicle.id != -1 && vehicle.getData(`v.windowOpen`) != null) {
				vehicle.removeData(`v.windowOpen`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.setTransparency`, function (client, vehicleIds, args) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.transparency`, args[0], true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.setHandbrake`, function (client, vehicleIds, args) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.handbrake`, args[0], true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.setColours`, function (client, vehicleIds, args) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		// Synced from the server on Mafia 2
		if (server.game == V_GAME_MAFIA_TWO) {
			vehicle.setColours(args[0], args[1]);
		}
		vehicle.setData(`v.colour.rgb`, [args[0], args[1]], true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.v.headlightScale`, function (client, vehicleIds, x, y, z) {
	vehicleIds.forEach(function (vehicleId) {
		let vehicle = getElementFromId(vehicleId);
		if (vehicle == null) {
			return;
		}

		vehicle.setData(`v.headlightScale`, new Vec3(x, y, z), true);
	});
});
