/**
 * @file client.js
 * @side client
 * @see symbols/v-fixes-client.md for symbol and line-range map
 */

"use strict";

// ===========================================================================

// Games
const V_GAME_GTA_III = 1;
const V_GAME_GTA_VC = 2;
const V_GAME_GTA_SA = 3;
const V_GAME_GTA_UG = 4;
const V_GAME_GTA_IV = 5;
const V_GAME_GTA_IV_EFLC = 6;
const V_GAME_GTA_V = 50;
const V_GAME_MAFIA_ONE = 10;
const V_GAME_MAFIA_TWO = 11;
const V_GAME_MAFIA_THREE = 12;
const V_GAME_MAFIA_ONE_DE = 13;

// ===========================================================================

// IMPORTANT: Registers this resource's custom events. The number is how many values each one passes on. Without a line here,
// triggering that event fails. Many other resources (crp-gamemode included) depend on these names.
addEvent("OnPedEnteredSphereEx", 2);
addEvent("OnPedExitedSphereEx", 2);
addEvent("OnPedEnteredVehicleEx", 3); // Called when ped finishes entering vehicle (built-in onPedEnterVehicle is called when they start entering)
addEvent("OnPedExitedVehicleEx", 3); // Called when ped finishes exiting vehicle (built-in onPedExitVehicle is called when they start exiting)
addEvent("OnPedBusted", 1); // Called when police bust a player (immediately when invoked, will be too soon for when released from jail)
addEvent("OnPedEnterSniperMode", 1); // Called when ped starts aiming in sniper scope
addEvent("OnPedExitSniperMode", 1); // Called when ped stops aiming sniper scope, back to normal view
addEvent("OnPedChangeWeapon", 3); // Called on switch weapon
addEvent("OnPedChangeAmmo", 3); // Called when ammo changes for any reason (shooting, reloading, etc)
addEvent("OnPedDeathEx", 1); // Called when ped dies. Some games don't have onPedWasted yet. This one doesn't have killer or anything but it's better than nothing
addEvent("OnPickupPickedUp", 1); // Called when a pickup is picked up
addEvent("OnVehicleLightsChanged", 2); // Called when vehicle lights are toggled
addEvent("OnVehicleSirenChanged", 2); // Called when vehicle siren is toggled
addEvent("OnVehicleLockChanged", 2); // Called when vehicle locked status is toggled
addEvent("OnVehicleTaxiLightChanged", 2); // Called when vehicle taxi light is toggled
addEvent("OnVehicleInteriorLightChanged", 2); // Called when vehicle interior light is toggled
addEvent("OnVehicleHazardLightsChanged", 2); // Called when vehicle hazard light is toggled
addEvent("OnVehicleHealthChanged", 3); // Called when vehicle health changes

// IMPORTANT: Lets other resources apply an element's v.* data again. Without this export, resources that call it fail.
exportFunction("syncElementProperties", syncElementProperties);

// ===========================================================================

let logElementStreamIn = true; // Log every element that streams in, with its type and model
let sphereCheckInterval = 100; // ms between checks for entering/exiting spheres
let waitUntilInterval = 50; // ms between condition checks in waitUntil

let lastSphereCheck = 0;

let vehicle = null;
let vehicleSeat = 0;
let sphere = null;
// IMPORTANT: These remember what was already reported to the server. Without them, the same event would be sent on every frame.
let dead = false;
let weapon = -1;
let weaponAmmo = 0;
let busted = false;
let sniperMode = false;

// Mafia 1 (MafiaC) carried objects (v.carry). The game drops a carried object whenever the ped's game human is
// recreated (stream in, respawn, skin change), and carryObject fails if the human isn't spawned yet, so synced
// carries are checked on this interval and put back if they're missing.
let carryCheckEnabled = true;
let carryCheckInterval = 500; // ms

let appliedCarry = {}; // Ped ID -> the v.carry value last applied to it, as JSON

// Mafia 1 (MafiaC) items held in one hand (v.handItem). This only links a model to the ped's hand bone, so nothing about how
// they move changes. It needs a client with the frame functions (game.createModel and ped.getBoneFrame), older ones show nothing
let handItemEnabled = true;
let handItemBoneName = "r_hand";
let handItemCheckInterval = 500; // ms

let handItemFrames = {}; // Ped ID -> { json, pedModel, frame }

// Vehicle wheel/door counts, for v.wheelStatus and v.doorStatus with an id of -1 (all of them)
let vehicleWheelCount = 8;
let vehicleDoorCount = 6;

// Speed used for v.driveTo
let vehicleDriveToSpeed = 20.0;

// Vehicle scale (v.scale, a Vec3). The game resets a vehicle's matrix, so it's applied again every frame.
let vehicleScaleEnabled = true;

let appliedObjectScaleZ = {}; // Object ID -> how far v.scale has raised it
// v.objectPosition (a Vec3) moves an object to that position, plus how far v.scale raised it. Setting a server object's
// position directly overwrites that raise, so scaled objects the server moves should use this instead

// Mafia 1 speed limit/cruise control (v.speedLimit). The value is the forward speed to hold, in the same units as
// vehicle.velocity. The syncer moves vehicle.velocity toward it every frame, and velocity is in MafiaC's vehicle sync, so
// the other clients get it from the syncer. The engine can't do it: the game multiplies its force by the throttle, so
// there is none with the gas let go, and it works the RPM out from the wheels again on every update.
let vehicleCruiseControlEnabled = true;
let vehicleCruiseControlMaxAcceleration = 4.0; // Most the speed is changed by, per second. Keep it weaker than the brakes, so braking still slows the car
let vehicleCruiseControlCancelSpeedScale = 0.75; // Turns off when slower than this multiple of the target (braking, crashing). Doesn't start holding below it either
let vehicleCruiseControlMaxFrameTime = 100; // ms. Longer frames count as this long, so lag doesn't give a big push
let vehicleCruiseControlNudgeEngine = false; // Also change engineRPM and gear, with the settings below. This can't hold a speed by itself
let vehicleSpeedLimitOff = 1000.0; // A v.speedLimit of this or more means no limit (MafiaC-Server's default for a new vehicle)
let vehicleCruiseControlSpeedTolerance = 0.02; // Speed differences smaller than this fraction of the target are left alone
let vehicleCruiseControlRPMGain = 0.5; // How much of the speed difference (as a fraction of the target) goes into the RPM each frame
let vehicleCruiseControlMinRPMScale = 0.6; // Lowest RPM, as a multiple of the RPM when cruise control started
let vehicleCruiseControlMaxRPMScale = 1.4; // Highest RPM, as a multiple of the RPM when cruise control started
let vehicleCruiseControlShiftUpRPMScale = 1.3; // Shift up when still too slow at this multiple of the starting RPM
let vehicleCruiseControlShiftDownRPMScale = 0.7; // Shift down when still too fast at this multiple of the starting RPM
let vehicleCruiseControlShiftDelay = 1000; // ms between gear changes
let vehicleCruiseControlNeedsDriver = true; // Only hold the speed with someone in the driver seat

// The vehicle type's engine RPMs (the game's tables/vehicles.bin values), set as element data by the gamemode. When a
// vehicle has them, they replace the multiples of the starting RPM above. Without them, those multiples are used.
let vehicleCruiseControlUseEngineRPMs = true;
let vehicleCruiseControlIdleRPMKey = "v.idleRPM"; // Lowest RPM
let vehicleCruiseControlPowerBandMinRPMKey = "v.powerBandMinRPM"; // Shift down when still too fast at or below this
let vehicleCruiseControlPowerBandMaxRPMKey = "v.powerBandMaxRPM"; // Shift up when still too slow at or above this
let vehicleCruiseControlRedLineMaxRPMKey = "v.redLineMaxRPM"; // Highest RPM

let vehicleCruiseControlState = {}; // Vehicle ID -> { startRPM, lastShift, lastProcess, holding, cancelled }

// Mafia 1 high beams (v.highBeams, a bool). The headlight projector scale is multiplied by this when they're on. The
// model's own scale is read when they're turned on, since it can differ between models. Checked in OnEntityProcess, since
// the game resets the scale when it creates the car again.
let vehicleHighBeamsEnabled = true;
let vehicleHighBeamsKey = "v.highBeams";
let vehicleHighBeamsScaleTolerance = 0.01; // How far the scale can be from the high beams one before it's set again
let vehicleHighBeamsScale = new Vec3(1.5, 1.5, 2.0);

let vehicleDefaultHeadlightScale = {}; // Vehicle ID -> the model's own headlight scale, as [x, y, z]. Only while high beams are on

// ===========================================================================

bindEventHandler("OnResourceStart", thisResource, function (event, resource) {
	if (localPlayer == null) {
		return;
	}

	if (localPlayer.vehicle != null) {
		let seat = getPedVehicleSeat(localPlayer);
		vehicle = localPlayer.vehicle;
		vehicleSeat = seat;
	}

	if (typeof localPlayer.weapon != "undefined") {
		weapon = localPlayer.weapon;
	}

	if (typeof localPlayer.weaponAmmo != "undefined") {
		weaponAmmo = localPlayer.weaponAmmo;
	}

	if (game.game == V_GAME_GTA_III) {
		if (localPlayer.state == 51) {
			busted = true;
		}

		if (localPlayer.state == 12) {
			sniperMode = true;
		}
	}

	if (typeof ELEMENT_MARKER != "undefined") {
		getElementsByType(ELEMENT_MARKER).forEach(function (tempSphere) {
			let position = localPlayer.position;
			if (localPlayer.vehicle) {
				position = localPlayer.vehicle.position;
			}

			if (tempSphere.position.distance(position) <= tempSphere.radius) {
				sphere = tempSphere;
			}
		});
	}

	// IMPORTANT: These elements were already here before the resource started, so OnElementStreamIn never fires for them. Without
	// this, they keep the wrong state after a resource restart.
	getElementsByType(ELEMENT_PLAYER).forEach(player => {
		syncElementProperties(player);
	});

	getElementsByType(ELEMENT_VEHICLE).forEach(vehicle => {
		syncElementProperties(vehicle);
	});

	getElementsByType(ELEMENT_PED).forEach(ped => {
		syncElementProperties(ped);
	});
});

// ===========================================================================

addEventHandler("OnEntityProcess", function (event, entity) {
	if (entity == null) {
		console.error(`${thisResource.name} Vehicle process failed for vehicle ${entity} (${entity.id}). Vehicle is null`);
		return false;
	}

	if (localPlayer != null) {
		// IMPORTANT: Each client only reports on its own player. Without this check, every client would report every player, and the
		// server would get each event many times.
		if (entity == localPlayer) {
			if (entity.health <= 0) {
				// IMPORTANT: Only sends the death once. Without this check, it's sent every frame until the respawn, and the server
				// handles one death as hundreds.
				if (dead == false) {
					dead = true;
					triggerEvent("OnPedDeathEx", entity, entity);
					triggerNetworkEvent("OnPedDeathEx", entity.id);
				}
			} else {
				if (dead == true) {
					dead = false;
				}
			}

			if (typeof entity.weapon != "undefined") {
				if (weapon != -1) {
					if (weapon != entity.weapon) {
						triggerEvent("OnPedChangeWeapon", entity, entity, entity.weapon, weapon);
						triggerNetworkEvent("OnPedChangeWeapon", entity.id, entity.weapon, weapon);
						weapon = entity.weapon;
					}
				} else {
					weapon = entity.weapon;
				}
			}

			if (typeof entity.weaponAmmo != "undefined") {
				if (weaponAmmo != -1) {
					if (weaponAmmo != entity.weaponAmmo) {
						triggerEvent("OnPedChangeAmmo", entity, entity, entity.weaponAmmo, weaponAmmo);
						triggerNetworkEvent("OnPedChangeAmmo", entity.id, entity.weaponAmmo, weaponAmmo);
						weaponAmmo = entity.weaponAmmo;
					}
				} else {
					weaponAmmo = entity.weaponAmmo;
				}
			}

			// GTA 3
			if (game.game == V_GAME_GTA_III) {
				if (entity.state == 51) {
					if (busted == false) {
						busted = true;
						triggerEvent("OnPedBusted", entity, entity);
						triggerNetworkEvent("OnPedBusted", entity.id);
					}
				} else {
					if (busted == true) {
						busted = false;
					}
				}

				if (entity.state == 12) {
					if (sniperMode == false) {
						sniperMode = true;
						triggerEvent("OnPedEnterSniperMode", entity, entity);
						triggerNetworkEvent("OnPedEnterSniperMode", entity.id);
					}
				} else {
					if (sniperMode == true) {
						sniperMode = false;
						triggerEvent("OnPedExitSniperMode", entity, entity);
						triggerNetworkEvent("OnPedExitSniperMode", entity.id);
					}
				}
			}

			if (game.game <= V_GAME_GTA_IV) {
				if (entity.vehicle == null) {
					// IMPORTANT: Only sent when the player was in a vehicle the last time this ran. Without this check, players on foot
					// send an exit event on every frame.
					if (vehicle != null) {
						console.log(`[V-FIXES] OnPedEnteredVehicleEx: Ped: ${entity.id}, Vehicle: ${vehicle.id}, Seat: ${vehicleSeat}`);
						triggerEvent("OnPedExitedVehicleEx", entity, entity, vehicle, vehicleSeat);
						triggerNetworkEvent("OnPedExitedVehicleEx", entity.id, vehicle.id, vehicleSeat);
						vehicle = null;
						vehicleSeat = -1;
					}
				} else {
					if (vehicle == null) {
						let seat = getPedVehicleSeat(entity);
						console.log(`[V-FIXES] OnPedEnteredVehicleEx: Ped: ${entity.id}, Vehicle: ${entity.vehicle.id}, Seat: ${seat}`);
						triggerEvent("OnPedEnteredVehicleEx", entity, entity, entity.vehicle, seat);
						triggerNetworkEvent("OnPedEnteredVehicleEx", entity.id, entity.vehicle.id, seat);
						vehicle = entity.vehicle;
						vehicleSeat = seat;
					}
				}
			}

			// IMPORTANT: Going through every marker is slow, so it's only done every sphereCheckInterval ms. Without the time check,
			// it's done every frame and lowers the FPS on servers with many markers.
			if (typeof ELEMENT_MARKER != "undefined" && Date.now() - lastSphereCheck >= sphereCheckInterval) {
				lastSphereCheck = Date.now();

				let position = (entity.vehicle) ? entity.vehicle.position : entity.position;
				getElementsByType(ELEMENT_MARKER).forEach(function (tempSphere) {
					if (tempSphere.position.distance(position) <= tempSphere.radius) {
						if (sphere == null) {
							triggerEvent("OnPedEnteredSphereEx", entity, entity, tempSphere);
							triggerNetworkEvent("OnPedEnteredSphereEx", entity.id, tempSphere.id);
							sphere = tempSphere;
						}
					} else {
						if (sphere == tempSphere) {
							triggerEvent("OnPedExitedSphereEx", entity, entity, tempSphere);
							triggerNetworkEvent("OnPedExitedSphereEx", entity.id, tempSphere.id);
							sphere = null;
						}
					}
				});
			}

			// Set sphere variable to null, to fix issue when markers were deleted/hidden before exiting them.
			if (sphere && sphere.id == -1) {
				sphere = null;
			}
		}
	}

	if (entity.type == ELEMENT_VEHICLE) {
		if (vehicleScaleEnabled && game.game < V_GAME_GTA_IV && typeof entity.matrix != "undefined") {
			let scale = entity.getData("v.scale");
			if (scale != null) {
				let vehicleMatrix = entity.matrix;
				vehicleMatrix.setScale(new Vec3(scale.x, scale.y, scale.z));
				let vehiclePosition = entity.position;
				entity.matrix = vehicleMatrix;
				// IMPORTANT: Setting the matrix also changes the position, so the old one is put back. Without this, scaled vehicles
				// drift away from where they should be.
				entity.position = vehiclePosition;
			}
		}

		// Mafia 1 high beams, for every client and not just the syncer. The getter/setter throw when the car isn't spawned.
		if (game.game == V_GAME_MAFIA_ONE && vehicleHighBeamsEnabled) {
			let highBeams = (entity.getData(vehicleHighBeamsKey) == true);
			let defaultScale = vehicleDefaultHeadlightScale[entity.id];
			if (highBeams || typeof defaultScale != "undefined") {
				try {
					// Null when the model has no headlight projector
					let scale = entity.headlightScale;
					if (scale != null) {
						if (highBeams) {
							if (typeof defaultScale == "undefined") {
								defaultScale = [scale.x, scale.y, scale.z];
								vehicleDefaultHeadlightScale[entity.id] = defaultScale;
							}

							// The game resets the scale when it creates the car again, so compare with the real one
							let highScale = new Vec3(
								defaultScale[0] * vehicleHighBeamsScale.x,
								defaultScale[1] * vehicleHighBeamsScale.y,
								defaultScale[2] * vehicleHighBeamsScale.z
							);
							if (
								Math.abs(scale.x - highScale.x) > vehicleHighBeamsScaleTolerance
								|| Math.abs(scale.y - highScale.y) > vehicleHighBeamsScaleTolerance
								|| Math.abs(scale.z - highScale.z) > vehicleHighBeamsScaleTolerance
							) {
								entity.headlightScale = highScale;
							}
						} else {
							entity.headlightScale = new Vec3(defaultScale[0], defaultScale[1], defaultScale[2]);
							delete vehicleDefaultHeadlightScale[entity.id];
						}
					}
				} catch (error) {
					// Not spawned yet
				}
			}
		}

		// IMPORTANT: Only the vehicle's syncer reports and controls it. Without this check, every client near the car would, and
		// they'd work against each other.
		if (entity.isSyncer) {
			if (game.game == V_GAME_MAFIA_ONE) {
				reportVehicleStateChanges(entity);
			}

			// Mafia 1 cruise control (see v.speedLimit above). The getters/setters throw when the car isn't spawned.
			if (game.game == V_GAME_MAFIA_ONE && vehicleCruiseControlEnabled) {
				let speedLimit = entity.getData("v.speedLimit");
				if (speedLimit != null && speedLimit > 0 && speedLimit < vehicleSpeedLimitOff) {
					try {
						if (!vehicleCruiseControlNeedsDriver || entity.getOccupant(0) != null) {
							let cruiseState = vehicleCruiseControlState[entity.id];
							if (typeof cruiseState == "undefined") {
								cruiseState = { startRPM: entity.engineRPM, lastShift: 0, lastProcess: Date.now(), holding: false, cancelled: false };

								// RPM range and shift points, from the vehicle type's RPMs when it has them all
								cruiseState.minRPM = cruiseState.startRPM * vehicleCruiseControlMinRPMScale;
								cruiseState.maxRPM = cruiseState.startRPM * vehicleCruiseControlMaxRPMScale;
								cruiseState.shiftUpRPM = cruiseState.startRPM * vehicleCruiseControlShiftUpRPMScale;
								cruiseState.shiftDownRPM = cruiseState.startRPM * vehicleCruiseControlShiftDownRPMScale;
								if (vehicleCruiseControlUseEngineRPMs) {
									let idleRPM = entity.getData(vehicleCruiseControlIdleRPMKey);
									let powerBandMinRPM = entity.getData(vehicleCruiseControlPowerBandMinRPMKey);
									let powerBandMaxRPM = entity.getData(vehicleCruiseControlPowerBandMaxRPMKey);
									let redLineMaxRPM = entity.getData(vehicleCruiseControlRedLineMaxRPMKey);
									if (idleRPM > 0 && powerBandMinRPM > idleRPM && powerBandMaxRPM > powerBandMinRPM && redLineMaxRPM > powerBandMaxRPM) {
										cruiseState.startRPM = Math.max(cruiseState.startRPM, idleRPM);
										cruiseState.minRPM = idleRPM;
										cruiseState.maxRPM = redLineMaxRPM;
										cruiseState.shiftUpRPM = powerBandMaxRPM;
										cruiseState.shiftDownRPM = powerBandMinRPM;
									}
								}

								vehicleCruiseControlState[entity.id] = cruiseState;
							}

							// Forward speed: velocity along the way the car faces (negative when reversing)
							let velocity = entity.velocity;
							let front = entity.rotationFront;
							let speed = (velocity.x * front.x) + (velocity.y * front.y) + (velocity.z * front.z);
							let speedDifference = (speedLimit - speed) / speedLimit;

							let frameTime = Math.min(Date.now() - cruiseState.lastProcess, vehicleCruiseControlMaxFrameTime) / 1000;
							cruiseState.lastProcess = Date.now();

							if (!cruiseState.cancelled) {
								if (speed >= speedLimit * vehicleCruiseControlCancelSpeedScale && entity.engine) {
									cruiseState.holding = true;
									let maxChange = vehicleCruiseControlMaxAcceleration * frameTime;
									let change = Math.min(Math.max(speedLimit - speed, -maxChange), maxChange);
									entity.velocity = new Vec3(
										velocity.x + (front.x * change),
										velocity.y + (front.y * change),
										velocity.z + (front.z * change)
									);
								} else if (cruiseState.holding) {
									// Braked, crashed or the engine went off. The server resets v.speedLimit
									cruiseState.cancelled = true;
									triggerNetworkEvent("OnVehicleCruiseControlCancelled", entity.id);
								}
							}

							// Gear below 1 is neutral or reverse, and those are left to the driver
							if (
								vehicleCruiseControlNudgeEngine
								&& !cruiseState.cancelled
								&& cruiseState.startRPM > 0
								&& entity.gear >= 1
								&& Math.abs(speedDifference) > vehicleCruiseControlSpeedTolerance
							) {
								let rpm = entity.engineRPM * (1.0 + (speedDifference * vehicleCruiseControlRPMGain));
								rpm = Math.min(Math.max(rpm, cruiseState.minRPM), cruiseState.maxRPM);
								entity.engineRPM = rpm;

								if (Date.now() - cruiseState.lastShift >= vehicleCruiseControlShiftDelay) {
									if (speedDifference > 0 && rpm >= cruiseState.shiftUpRPM && entity.gear < entity.handlingGearCount) {
										entity.gear = entity.gear + 1;
										cruiseState.lastShift = Date.now();
									} else if (speedDifference < 0 && rpm <= cruiseState.shiftDownRPM && entity.gear > 1) {
										entity.gear = entity.gear - 1;
										cruiseState.lastShift = Date.now();
									}
								}
							}
						} else {
							// The driver got out, so it doesn't start again for the next one
							let cruiseState = vehicleCruiseControlState[entity.id];
							if (typeof cruiseState != "undefined" && !cruiseState.cancelled) {
								cruiseState.cancelled = true;
								triggerNetworkEvent("OnVehicleCruiseControlCancelled", entity.id);
							}
						}
					} catch (error) {
						// Not spawned yet
					}
				} else if (typeof vehicleCruiseControlState[entity.id] != "undefined") {
					delete vehicleCruiseControlState[entity.id];
					try {
						entity.speedLimit = vehicleSpeedLimitOff;
					} catch (error) {
						// Not spawned yet
					}
				}
			}

			// Tell server about some vehicle properties that are not synced by default
			/*
			if (typeof entity.lights != "undefined") {
				if (entity.getData("v.lights") != entity.lights) {
					triggerEvent("OnVehicleLightsChanged", entity, entity, entity.lights);
					triggerNetworkEvent("OnVehicleLightsChanged", entity.id, entity.lights);
				}
			}

			if (game.game == V_GAME_GTA_IV) {
				if (typeof entity.siren != "undefined") {
					if (entity.getData("v.siren") != entity.siren) {
						triggerEvent("OnVehicleSirenChanged", entity, entity, entity.siren);
						triggerNetworkEvent("OnVehicleSirenChanged", entity.id, entity.siren);
					}
				}
			}

			if (typeof entity.hazardLights != "undefined") {
				if (entity.getData("v.hazardLights") != entity.hazardLights) {
					triggerEvent("OnVehicleHazardLightsChanged", entity, entity, entity.hazardLights);
					triggerNetworkEvent("OnVehicleHazardLightsChanged", entity.id, entity.hazardLights);
				}
			}

			if (typeof entity.interiorLight != "undefined") {
				if (entity.getData("v.interiorLight") != entity.interiorLight) {
					triggerEvent("OnVehicleInteriorLightChanged", entity, entity, entity.interiorLight);
					triggerNetworkEvent("OnVehicleInteriorLightChanged", entity.id, entity.interiorLight);
				}
			}
			*/

			//if (game.game <= V_GAME_GTA_IV) {
			//if (typeof entity.locked != "undefined") {
			//	if (entity.getData("v.locked") != entity.locked) {
			//		triggerEvent("OnVehicleLockChanged", entity, entity, entity.locked);
			//		triggerNetworkEvent("OnVehicleLockChanged", entity.id, entity.locked);
			//	}
			//}

			//if (typeof entity.taxiLight != "undefined") {
			//	if (entity.getData("v.taxiLight") != entity.taxiLight) {
			//		//triggerEvent("OnVehicleTaxiLightChanged", entity, entity, entity.taxiLight);
			//		triggerNetworkEvent("OnVehicleTaxiLightChanged", entity.id, entity.taxiLight);
			//	}
			//}
			//}

			//if (typeof entity.health != "undefined") {
			//	if (entity.getData("v.health") != entity.health) {
			//		triggerEvent("OnVehicleHealthChanged", entity, entity, entity.getData("v.health"), entity.health);
			//		triggerNetworkEvent("OnVehicleHealthChanged", entity.id, entity.getData("v.health"), entity.health);
			//	}
			//}

			//if (game.game == V_GAME_GTA_IV) {
			//	if (entity.getData("v.locked") != natives.getCarDoorLockStatus(entity)) {
			//		triggerEvent("OnVehicleLockChanged", entity, entity, natives.getCarDoorLockStatus(entity));
			//		triggerNetworkEvent("OnVehicleLockChanged", entity.id, natives.getCarDoorLockStatus(entity));
			//	}
			//}

			/*
			if (game.game <= V_GAME_GTA_IV) {
				let tireStates = entity.getData("v.tires");
				if (typeof tireStates != "undefined" && tireStates != null) {
					let updatedTireStates = [];
					for (let i = 0; i < 4; i++) {
						if (typeof tireStates[i] != "undefined") {
							if (game.game == V_GAME_GTA_IV) {
								if (tireStates[i] != natives.isCarTyreBurst(entity, i)) {
									updatedTireStates.push([i, natives.isCarTyreBurst(entity, i)]);
								}
							} else if (game.game <= V_GAME_GTA_VC) {
								if (tireStates[i] != entity.getWheelStatus(i)) {
									updatedTireStates.push([i, entity.getWheelStatus(i)]);
								}
							}

							if (updatedTireStates.length > 0) {
								triggerNetworkEvent("OnVehicleTireStatesChanged", entity.id, updatedTireStates);
							}
						}
					}
				}

				let doorStates = entity.getData("v.doors");
				if (typeof doorStates != "undefined") {
					let updatedDoorStates = [];
					for (let i = 0; i < 4; i++) {
						if (game.game <= V_GAME_GTA_VC) {
							if (doorStates[i] != entity.getDoorStatus(i)) {
								updatedDoorStates.push([i, entity.getDoorStatus(i)]);
							}
						}
					}
				}

				let panelStates = entity.getData("v.panels");
				if (typeof panelStates != "undefined") {
					let updatedPanelStates = [];
					for (let i = 0; i < 4; i++) {
						if (game.game <= V_GAME_GTA_VC) {
							if (panelStates[i] != entity.getPanelStatus(i)) {
								updatedPanelStates.push([i, entity.getPanelStatus(i)]);
							}
						}
					}
				}
			}
			*/
		}
	}
});

// ===========================================================================

addEventHandler("OnPedEnteredVehicle", function (event, ped, vehicle, seat) {
	console.log(`[${thisResource.name}] Ped ${ped.id} entered vehicle ${vehicle.id} in seat ${seat}`);
	triggerNetworkEvent("OnPedEnteredVehicleEx", ped.id, vehicle.id, seat);
});

// ===========================================================================

addEventHandler("OnPedExitedVehicle", function (event, ped) {
	console.log(`[${thisResource.name}] Ped ${ped.id} exited vehicle`);
	triggerNetworkEvent("OnPedExitedVehicleEx", ped.id);
});

// ===========================================================================

addEventHandler("OnPedEnteringVehicle", function (event, ped, vehicle, seat) {
	console.log(`[${thisResource.name}] Ped ${ped.id} is entering vehicle ${vehicle.id} in seat ${seat}`);
	triggerNetworkEvent("OnPedEnteringVehicleEx", ped.id, vehicle.id, seat);
});

// ===========================================================================

addEventHandler("OnPedExitingVehicle", function (event, ped, vehicle, seat) {
	console.log(`[${thisResource.name}] Ped ${ped.id} is exiting vehicle`);
	triggerNetworkEvent("OnPedExitingVehicleEx", ped.id, vehicle.id, seat);
});

// ===========================================================================

function getPedVehicleSeat(ped) {
	for (let i = 0; i <= 3; i++) {
		if (ped.vehicle.getOccupant(i) == ped) {
			return i;
		}
	}
	return 0;
}

// ===========================================================================

if (game.game == V_GAME_GTA_IV) {
	addEventHandler("OnAddIVNetworkEvent", function (event, type, name, data, data2) {
		console.log(`IV Network event: ${name} with type ${type} dataLength: ${data.byteLength}`);
		if (type == 3) {
			triggerNetworkEvent("OnAddIVNetworkEvent", type, name, data, data2);
		}
	});
}

// ===========================================================================

addEventHandler("OnElementStreamIn", function (event, element) {
	if (logElementStreamIn) {
		// Dummies have no model
		let model = "";
		try {
			model = element.model || element.modelIndex || "";
		} catch (error) {
		}
		console.log(`[${thisResource.name}] OnElementStreamIn for element ${element.id} (type ${element.type}${(model != "") ? `, model ${model}` : ""})`);
	}

	// IMPORTANT: Applies everything the server set on this element when it comes into range. Without this, cars have the wrong
	// lights, locks, damage and so on for anyone who wasn't near when it was set.
	syncElementProperties(element);
});

// ===========================================================================

// Element data keys that get applied again when an element streams in
const syncedElementDataKeys = {
	generic: [
		"v.interior",
		"v.collisions",
		"v.invincible",
	],
	ped: [
		"v.heading",
		"v.fightStyle",
		"v.walkStyle",
		"v.bodyPartHead",
		"v.bodyPartUpper",
		"v.bodyPartLower",
		"v.bodyPropHat",
		"v.carry",
		"v.handItem",
		"v.bleeding",
		"v.weapon",
		"v.wander",
		"v.stayInSamePlace",
		"v.crouching",
		"v.headVisible",
		"v.hatVisible",
		"v.helmet",
		"v.behavior",
	],
	vehicle: [
		"v.colour",
		"v.colour.rgb",
		"v.engine",
		"v.lights",
		"v.siren",
		"v.sirenLight",
		"v.indicatorLeft",
		"v.indicatorRight",
		"v.locked",
		"v.hazardLights",
		"v.interiorLight",
		"v.taxiLight",
		"v.trunk",
		"v.upgrades",
		"v.livery",
		"v.dirtLevel",
		"v.engineDamage",
		"v.alarm",
		"v.tow",
		"v.roof",
		"v.damage",
		"v.beacons",
		"v.headlightScale",
		"v.indicatorLights",
		"v.radioStation",
		"v.beaconLeft",
		"v.beaconRight",
		"v.indicatorsEnabled",
		"v.autoIndicators",
		"v.brakeLights",
		"v.autoBrakeLights",
		"v.reverseLights",
		"v.autoReverseLights",
		"v.projectors",
		"v.headlights",
		"v.hood",
		"v.wipers",
		"v.horn",
		"v.handlingMass",
		"v.handlingEnginePower",
		"v.handlingEngineTorque",
		"v.handlingGearCount",
		"v.handlingBrakeEfficiency",
		"v.handlingHandbrakeEfficiency",
		"v.handlingFuelTankCapacity",
		"v.handlingFuelConsumption",
		"v.fuel",
		"v.speedLimit",
		"v.alpha",
		"v.tuning",
		"v.plate",
		"v.soundEnabled",
		"v.customEngineValues",
		"v.transparency",
		"v.handbrake",
	],
	object: [
		"v.scale",
		"v.objectPosition", // After v.scale, so the raise is known
	],
};

// These are applied even when not set, since having no value means something (i.e. stop wandering, detach from tow)
// IMPORTANT: Keys that aren't in this list are skipped when they have no value. Without this list, a ped keeps wandering or a car
// stays attached after the server removes the value.
const nullableElementDataKeys = [
	"v.wander",
	"v.tow",
];

// ===========================================================================

function getElementDataCategory(element) {
	switch (element.type) {
		case ELEMENT_PED:
		case ELEMENT_PLAYER:
			return "ped";

		case ELEMENT_VEHICLE:
			return "vehicle";

		default:
			if (typeof ELEMENT_OBJECT != "undefined" && element.type == ELEMENT_OBJECT) {
				return "object";
			}
			return null;
	}
}

// ===========================================================================

function syncElementProperties(element) {
	if (typeof element == "number") {
		element = getElementFromId(element);
	}

	if (element == null) {
		return false;
	}

	let keys = syncedElementDataKeys.generic;
	let category = getElementDataCategory(element);
	if (category != null) {
		keys = keys.concat(syncedElementDataKeys[category]);
	}

	keys.forEach(key => {
		let value = element.getData(key);
		if (value != null || nullableElementDataKeys.indexOf(key) != -1) {
			applyElementData(element, key, value);
		}
	});

	if (game.game == V_GAME_GTA_IV && element.type == ELEMENT_PLAYER) {
		let playerClient = getClientFromPlayerElement(element);
		if (playerClient != null) {
			natives.setDisplayPlayerNameAndIcon(playerClient.index, false);
		}
	}
}

// ===========================================================================

function applyElementData(element, key, value) {
	switch (key) {
		case "v.interior":
			if (typeof element.interior != "undefined" && value != null) {
				element.interior = value;
			}
			return;

		case "v.collisions":
			if (value == null) {
				return;
			}

			if (game.game == V_GAME_GTA_IV && element.type == ELEMENT_VEHICLE) {
				natives.setCarCollision(element, !!value);
			} else if (typeof element.collisionsEnabled != "undefined") {
				element.collisionsEnabled = value;
			}
			return;

		// No value means not invincible
		case "v.invincible":
			if (game.game == V_GAME_MAFIA_TWO) {
				if (typeof element.invulnerable != "undefined") {
					element.invulnerable = !!value;
				}
				return;
			}

			if (typeof element.invincible != "undefined") {
				element.invincible = !!value;
			}

			if (game.game < V_GAME_GTA_IV && typeof element.setProofs == "function") {
				element.setProofs(!!value, !!value, !!value, !!value, !!value);
			}
			return;

		// One-off (set, then removed by whoever set it so it isn't applied again on stream-in)
		case "v.health":
			if (value == null) {
				return;
			}

			if (game.game == V_GAME_GTA_IV && element.type == ELEMENT_VEHICLE) {
				natives.setCarHealth(element, Number(value));
			} else if (typeof element.health != "undefined") {
				element.health = Number(value);
			}
			return;

		case "v.position":
			// IMPORTANT: Only the syncer moves the element, and everyone else gets the position from them. Without this check, each
			// client moves it separately and it jumps around.
			if (element.isSyncer && value != null) {
				element.position = value;
			}
			return;

		case "v.velocity":
			if (typeof element.velocity != "undefined" && value != null) {
				element.velocity = value;
			}
			return;

		case "v.heading":
			if (typeof element.heading != "undefined" && value != null) {
				element.heading = value;
			}
			return;

		default:
			break;
	}

	switch (getElementDataCategory(element)) {
		case "ped":
			applyPedData(element, key, value);
			break;

		case "vehicle":
			applyVehicleData(element, key, value);
			break;

		case "object":
			applyObjectData(element, key, value);
			break;

		default:
			break;
	}
}

// ===========================================================================

function applyPedData(ped, key, value) {
	// Only v.wander, v.carry and v.handItem do anything with an empty value
	if (value == null && key != "v.wander" && key != "v.carry" && key != "v.handItem") {
		return;
	}

	switch (key) {
		case "v.fightStyle":
			if (typeof ped.setFightStyle != "undefined") {
				ped.setFightStyle(value[0], value[1]);
			}
			break;

		case "v.walkStyle":
			// For GTA SA
			if (typeof ped.walkStyle != "undefined") {
				ped.walkStyle = value;
			}

			// For GTA IV
			if (game.game == V_GAME_GTA_IV) {
				natives.requestAnims(value);
				natives.setAnimGroupForChar(ped, value);
			}
			break;

		case "v.bodyPartHead":
			if (typeof ped.changeBodyPart != "undefined") {
				ped.changeBodyPart(0, Number(value[0]), Number(value[1]));
			}
			break;

		case "v.bodyPartUpper":
			if (typeof ped.changeBodyPart != "undefined") {
				ped.changeBodyPart(1, Number(value[0]), Number(value[1]));
			}
			break;

		case "v.bodyPartLower":
			if (typeof ped.changeBodyPart != "undefined") {
				ped.changeBodyPart(2, Number(value[0]), Number(value[1]));
			}
			break;

		case "v.bodyPropHat":
			if (game.game == V_GAME_GTA_IV) {
				natives.setCharPropIndex(ped, 0, Number(value));
			}
			break;

		case "v.bleeding":
			if (game.game <= V_GAME_GTA_VC) {
				ped.bleeding = value;
			} else if (game.game == V_GAME_GTA_IV) {
				natives.setCharBleeding(ped, value);
			}
			break;

		case "v.weapon":
			if (typeof ped.giveWeapon != "undefined") {
				if (game.game == V_GAME_MAFIA_ONE) {
					ped.giveWeapon(value[0], value[2], value[1]);
				} else {
					ped.giveWeapon(value[0], value[1] + value[2], value[3]);
				}
			}
			break;

		case "v.wander":
			if (ped.type == ELEMENT_PLAYER) {
				break;
			}

			if (game.game == V_GAME_GTA_IV) {
				if (value == null) {
					natives.taskStandStill(ped, 9999999);
				} else {
					natives.taskWanderStandard(ped);
				}
			} else if (game.game <= V_GAME_GTA_SA && value != null) {
				// A number is the wander path to use
				if (typeof value == "number" && typeof ped.setWanderPath == "function") {
					ped.setWanderPath(value);
				}
				ped.wanderRandomly = true;
			}
			break;

		// Mafia 1 (MafiaC): [model, offset x, offset y, offset z]. Only the client that calls carryObject sees it.
		// Takes it off for null. If it can't be applied yet, the carry check interval tries again later.
		case "v.carry":
			// Older MafiaC clients don't have carryObject
			if (game.game != V_GAME_MAFIA_ONE || typeof ped.carryObject != "function") {
				break;
			}

			try {
				if (value == null) {
					// Only take off what came from v.carry, so local-only carries from other scripts are left alone
					if (appliedCarry[ped.id] != null && ped.carriedObject != null) {
						ped.stopCarryingObject();
					}
					delete appliedCarry[ped.id];
					break;
				}

				let json = JSON.stringify(value);
				if (ped.carriedObject == value[0] && appliedCarry[ped.id] == json) {
					break;
				}

				if (ped.carryObject(value[0], new Vec3(value[1], value[2], value[3])) === false) {
					delete appliedCarry[ped.id];
					break;
				}

				appliedCarry[ped.id] = json;
			} catch (error) {
				// Usually "human not spawned" right after streaming in
				delete appliedCarry[ped.id];
			}
			break;

		// Mafia 1 (MafiaC): [model, position x, y, z, rotation x, y, z], relative to the hand bone. Null takes it away
		case "v.handItem":
			applyHandItem(ped, value);
			break;

		case "v.stayInSamePlace":
			if (typeof ped.stayInSamePlace != "undefined") {
				ped.stayInSamePlace = !!value;
			}
			break;

		case "v.crouching":
			if (typeof ped.crouching != "undefined") {
				ped.crouching = !!value;
			}
			break;

		case "v.headVisible":
			if (typeof ped.headVisible != "undefined") {
				ped.headVisible = !!value;
			}
			break;

		case "v.hatVisible":
			if (typeof ped.setHatVisible == "function") {
				ped.setHatVisible(!!value);
			}
			break;

		case "v.helmet":
			if (value == true && typeof ped.giveHelmet == "function") {
				ped.giveHelmet();
			} else if (value == false && typeof ped.removeHelmet == "function") {
				ped.removeHelmet();
			}
			break;

		case "v.behavior":
			if (typeof ped.setBehavior == "function") {
				ped.setBehavior(value);
			}
			break;

		// The ones below are one-off actions. Whoever sets them removes them again shortly after, so they aren't
		// applied again when the ped streams in. Positions are [x, y, z].
		case "v.armour":
			if (typeof ped.armour != "undefined") {
				ped.armour = Number(value);
			}
			break;

		case "v.walkTo":
			if (typeof ped.walkTo == "function") {
				ped.walkTo(new Vec3(value[0], value[1], value[2]));
			}
			break;

		case "v.runTo":
			if (typeof ped.runTo == "function") {
				ped.runTo(new Vec3(value[0], value[1], value[2]));
			}
			break;

		case "v.sprintTo":
			if (typeof ped.sprintTo == "function") {
				ped.sprintTo(new Vec3(value[0], value[1], value[2]));
			}
			break;

		// [x, y, z, duration]
		case "v.lookAt":
			if (typeof ped.lookAt == "function") {
				if (game.game == V_GAME_MAFIA_TWO) {
					ped.lookAt(new Vec3(value[0], value[1], value[2]));
				} else {
					ped.lookAt(new Vec3(value[0], value[1], value[2]), value[3]);
				}
			}
			break;

		// Element ID to aim at
		case "v.pointGunAt":
			if (typeof ped.pointGunAt == "function" && getElementFromId(value) != null) {
				ped.pointGunAt(getElementFromId(value));
			}
			break;

		case "v.shootAt":
			if (typeof ped.shootAt == "function") {
				ped.shootAt(new Vec3(value[0], value[1], value[2]));
			}
			break;

		case "v.throwGrenade":
			if (typeof ped.throwGrenade == "function") {
				ped.throwGrenade(new Vec3(value[0], value[1], value[2]));
			}
			break;

		case "v.threatSearch":
			if (typeof ped.setThreatSearch == "function") {
				ped.setThreatSearch(value);
			}
			break;

		case "v.clearThreatSearch":
			if (typeof ped.clearThreatSearch == "function") {
				ped.clearThreatSearch();
			}
			break;

		case "v.pedStats":
			if (typeof ped.setPedStats == "function") {
				ped.setPedStats(value);
			}
			break;

		// [vehicle ID, seat]
		case "v.warpIntoVehicle":
			if (typeof ped.warpIntoVehicle == "function" && getElementFromId(value[0]) != null) {
				ped.warpIntoVehicle(getElementFromId(value[0]), value[1]);
			}
			break;

		// [vehicle ID, as driver]
		case "v.enterVehicle":
			if (typeof ped.enterVehicle == "function" && getElementFromId(value[0]) != null) {
				ped.enterVehicle(getElementFromId(value[0]), value[1]);
			}
			break;

		case "v.exitVehicle":
			if (typeof ped.exitVehicle == "function") {
				ped.exitVehicle();
			}
			break;

		case "v.hailTaxi":
			if (typeof ped.hailTaxi == "function") {
				ped.hailTaxi();
			}
			break;

		case "v.resurrect":
			if (typeof ped.resurrect == "function") {
				ped.resurrect();
			}
			break;

		case "v.jump":
			if (typeof ped.jumping != "undefined") {
				ped.jumping = true;
			}
			break;

		case "v.anim":
			if (typeof ped.playAnimation == "function") {
				ped.playAnimation(value);
			}
			break;

		// Animation name, or true for any
		case "v.stopAnim":
			if (typeof ped.stopAnimation == "function") {
				if (typeof value == "string") {
					ped.stopAnimation(value);
				} else {
					ped.stopAnimation();
				}
			}
			break;

		case "v.stopTask":
			if (game.game == V_GAME_MAFIA_ONE) {
				if (typeof ped.idle == "function") {
					ped.idle();
				}
			} else if (typeof ped.stop == "function") {
				ped.stop();
			}
			break;

		case "v.kill":
			if (typeof ped.kill == "function") {
				ped.kill();
			}
			break;

		case "v.revive":
			if (typeof ped.revive == "function") {
				ped.revive();
			}
			break;

		case "v.clearWeapons":
			if (typeof ped.clearWeapons == "function") {
				ped.clearWeapons();
			}
			break;

		case "v.takeWeapon":
			if (typeof ped.takeWeapon == "function") {
				ped.takeWeapon(value);
			}
			break;

		case "v.dropWeapon":
			if (typeof ped.dropWeapon == "function") {
				ped.dropWeapon();
			}
			break;

		case "v.reloadWeapon":
			if (typeof ped.reloadWeapon == "function") {
				ped.reloadWeapon();
			}
			break;

		case "v.breath":
			if (typeof ped.breath == "function") {
				ped.breath();
			}
			break;

		// [property ID, value]
		case "v.property":
			if (typeof ped.setProperty == "function") {
				ped.setProperty(value[0], value[1]);
			}
			break;

		case "v.removeBodyPart":
			if (typeof ped.removeBodyPart == "function") {
				ped.removeBodyPart(value);
			}
			break;

		// [wait state, time]
		case "v.waitState":
			if (typeof ped.setWaitState == "function") {
				ped.setWaitState(value[0], value[1]);
			}
			break;

		// Properties with the same name as the key (without "v.")
		case "v.stamina":
		case "v.staminaDuration":
		case "v.torsoRotation":
			if (typeof ped[key.substring(2)] != "undefined") {
				ped[key.substring(2)] = value;
			}
			break;

		default:
			break;
	}
}

// ===========================================================================

if (game.game == V_GAME_MAFIA_ONE && carryCheckEnabled) {
	setInterval(function () {
		if (localPlayer == null || typeof localPlayer.carryObject != "function") {
			return;
		}

		let peds = getElementsByType(ELEMENT_PED);
		let pedIds = peds.map(ped => ped.id);
		getElementsByType(ELEMENT_PLAYER).forEach(player => {
			if (pedIds.indexOf(player.id) == -1) {
				peds.push(player);
			}
		});

		peds.forEach(ped => {
			let value = ped.getData("v.carry");
			if (value != null) {
				// A dead ped or one in a vehicle can't carry, and the server clears v.carry on death
				if (ped.carriedObject == null && ped.health > 0 && ped.vehicle == null) {
					delete appliedCarry[ped.id];
					try {
						// IMPORTANT: Puts back an object the game dropped. Without this check, carried objects are gone after a respawn or
						// skin change.
						if (ped.carryObject(value[0], new Vec3(value[1], value[2], value[3])) !== false) {
							appliedCarry[ped.id] = JSON.stringify(value);
						}
					} catch (error) {
						// Usually "human not spawned" right after streaming in
					}
				}
			} else if (appliedCarry[ped.id] != null) {
				try {
					// Only take off what came from v.carry, so local-only carries from other scripts are left alone
					if (ped.carriedObject != null) {
						ped.stopCarryingObject();
					}
				} catch (error) {
				}
				delete appliedCarry[ped.id];
			}
		});
	}, carryCheckInterval);
}

// ===========================================================================

function isHandItemSupported() {
	return game.game == V_GAME_MAFIA_ONE && handItemEnabled && typeof game.createModel == "function"
		&& localPlayer != null && typeof localPlayer.getBoneFrame == "function";
}

// ===========================================================================

function removeHandItem(pedId) {
	let state = handItemFrames[pedId];
	if (state == null) {
		return;
	}

	delete handItemFrames[pedId];
	try {
		if (state.frame.exists) {
			state.frame.destroy();
		}
	} catch (error) {
		// Already gone with the map
	}
}

// ===========================================================================

function applyHandItem(ped, value) {
	if (!isHandItemSupported()) {
		return;
	}

	try {
		if (value == null || ped.health <= 0) {
			removeHandItem(ped.id);
			return;
		}

		// Kept unless it's been lost, which happens when the ped's model is recreated (stream in, respawn, skin change)
		let json = JSON.stringify(value);
		let state = handItemFrames[ped.id];
		if (state != null && state.json == json && state.pedModel == ped.modelIndex && state.frame.exists && state.frame.parentFrame != null) {
			return;
		}

		removeHandItem(ped.id);

		let bone = ped.getBoneFrame(handItemBoneName);
		if (bone == null) {
			return;
		}

		let frame = game.createModel(value[0], new Vec3(value[1], value[2], value[3]), bone);
		frame.localPosition = new Vec3(value[1], value[2], value[3]);
		frame.localRotation = new Vec3(value[4], value[5], value[6]);
		handItemFrames[ped.id] = { json: json, pedModel: ped.modelIndex, frame: frame };
	} catch (error) {
		// Usually the ped not being spawned yet. The check interval tries again
		removeHandItem(ped.id);
	}
}

// ===========================================================================

if (game.game == V_GAME_MAFIA_ONE && handItemEnabled) {
	setInterval(function () {
		if (!isHandItemSupported()) {
			return;
		}

		let peds = getElementsByType(ELEMENT_PED);
		let pedIds = peds.map(ped => ped.id);
		getElementsByType(ELEMENT_PLAYER).forEach(player => {
			if (pedIds.indexOf(player.id) == -1) {
				peds.push(player);
			}
		});

		peds.forEach(ped => {
			let value = ped.getData("v.handItem");
			if (value != null || handItemFrames[ped.id] != null) {
				applyHandItem(ped, value);
			}
		});
	}, handItemCheckInterval);

	addEventHandler("OnResourceStop", function (event, resource) {
		if (resource == thisResource) {
			Object.keys(handItemFrames).forEach(removeHandItem);
		}
	});
}

// ===========================================================================

function applyVehicleData(vehicle, key, value) {
	// Only v.tow does anything with an empty value
	if (value == null && key != "v.tow") {
		return;
	}

	switch (key) {
		case "v.colour":
			if (game.game <= V_GAME_GTA_IV) {
				vehicle.colour1 = value[0];
				vehicle.colour2 = value[1];

				if (value[2] != -1) {
					vehicle.colour3 = value[2];
				}

				if (value[3] != -1) {
					vehicle.colour4 = value[3];
				}
			}
			break;

		case "v.colour.rgb":
			if (game.game <= V_GAME_GTA_VC) {
				vehicle.setRGBColours(value[0], value[1]);
			} else if (typeof vehicle.setColours == "function") {
				// Mafia
				vehicle.setColours(value[0], value[1]);
			}
			break;

		case "v.engine":
			if (game.game != V_GAME_MAFIA_ONE) {
				vehicle.engine = value;
			}
			break;

		case "v.lights":
			if (typeof vehicle.lights != "undefined") {
				vehicle.lights = value;
			}
			break;

		case "v.siren":
			if (typeof vehicle.siren != "undefined" && game.game != V_GAME_MAFIA_ONE) {
				vehicle.siren = value;
			}
			break;

		case "v.sirenLight":
			if (game.game <= V_GAME_GTA_VC) {
				vehicle.sirenLight = value;
			}
			break;

		case "v.indicatorLeft":
			vehicle.indicatorsEnabled = true;
			vehicle.indicatorLeft = value;
			break;

		case "v.indicatorRight":
			vehicle.indicatorsEnabled = true;
			vehicle.indicatorRight = value;
			break;

		case "v.locked":
			// To-do: The status shouldn't be 2 for games other than GTA IV
			if (game.game <= V_GAME_GTA_SA) {
				let lockStatus = (value == 2) ? false : value;
				vehicle.locked = (typeof lockStatus == "number") ? !!lockStatus : lockStatus;
			} else if (game.game == V_GAME_GTA_IV) {
				vehicle.lockedStatus = (value == true) ? 2 : 1;
			} else if (typeof vehicle.locked != "undefined") {
				vehicle.locked = !!value;
			} else if(game.game == V_GAME_MAFIA_ONE) {
				natives.doorLock(vehicle, value);
			}
			break;

		case "v.hazardLights":
			if (game.game == V_GAME_GTA_IV) {
				natives.setVehHazardlights(vehicle, !!value);
			} else if (typeof vehicle.hazardLights != "undefined") {
				vehicle.hazardLights = !!value;
			}
			break;

		case "v.indicatorLights":
			if (game.game == V_GAME_GTA_IV) {
				natives.setVehIndicatorlights(vehicle, !!value);
			}
			break;

		case "v.interiorLight":
			if (game.game == V_GAME_GTA_IV) {
				natives.setVehInteriorlight(vehicle, !!value);
			}
			break;

		case "v.taxiLight":
			if (game.game == V_GAME_GTA_III || game.game == V_GAME_GTA_VC) {
				natives.SET_TAXI_LIGHTS(vehicle.ref, (value) ? 1 : 0);
			} else if (game.game == V_GAME_GTA_IV) {
				natives.setTaxiLights(vehicle, value);
			} else if (typeof vehicle.taxiLight != "undefined") {
				vehicle.taxiLight = value;
			}
			break;

		case "v.trunk":
			if (game.game == V_GAME_GTA_III || game.game == V_GAME_GTA_VC) {
				if (value == true) {
					natives.POP_CAR_BOOT(vehicle.ref);
				}
			} else if (game.game == V_GAME_GTA_IV) {
				if (value == true) {
					natives.openCarDoor(vehicle, 5);
				} else {
					natives.shutCarDoor(vehicle, 5);
				}
			} else if (typeof vehicle.trunk != "undefined") {
				vehicle.trunk = value;
			}
			break;

		case "v.upgrades":
			if (game.game == V_GAME_GTA_SA) {
				for (let i in value) {
					if (value[i] != 0) {
						vehicle.addUpgrade(value[i]);
					}
				}
			} else if (game.game == V_GAME_GTA_IV) {
				for (let i = 0; i < value.length; i++) {
					natives.turnOffVehicleExtra(vehicle, i, (value[i] == 1) ? false : true);
				}
			}
			break;

		case "v.livery":
			if (game.game == V_GAME_GTA_SA) {
				vehicle.setPaintJob(value);
			} else if (game.game == V_GAME_GTA_IV) {
				natives.setCarLivery(vehicle, value);
			} else if (typeof vehicle.livery != "undefined") {
				vehicle.livery = value;
			}
			break;

		case "v.dirtLevel":
			if (game.game == V_GAME_GTA_IV) {
				natives.setVehicleDirtLevel(vehicle, value);
			} else if (game.game == V_GAME_MAFIA_TWO) {
				vehicle.dirt = value;
			} else if (typeof vehicle.dirtLevel != "undefined") {
				vehicle.dirtLevel = value;
			}
			break;

		case "v.engineDamage":
			// Engine damage is the inverse of engine health (0 = no damage, 1000 = dead)
			if (game.game == V_GAME_GTA_IV) {
				natives.setEngineHealth(vehicle, 1000 - value);
			} else if (typeof vehicle.engineHealth != "undefined") {
				vehicle.engineHealth = 1000 - value;
			} else if (typeof vehicle.engineDamage != "undefined") {
				vehicle.engineDamage = value;
			}
			break;

		case "v.alarm":
			if (game.game == V_GAME_GTA_IV) {
				natives.setVehAlarmDuration(vehicle, value);
				natives.setVehAlarm(vehicle, (value > 0) ? true : false);
			} else if (game.game <= V_GAME_GTA_VC) {
				vehicle.alarm = value;
			}
			break;

		case "v.tow":
			if (game.game == V_GAME_GTA_IV) {
				let towedByVehicle = (value != null) ? getElementFromId(value) : null;
				if (towedByVehicle != null) {
					let towOffsets = natives.getOffsetsForAttachCarToCar(vehicle, towedByVehicle);
					let dimensions = natives.getModelDimensions(natives.getCarModel(vehicle));
					natives.attachCarToCar(vehicle, towedByVehicle, 0, new Vec3(0.0, (dimensions[0].y / 2), 0.7), towOffsets[1]);
				} else {
					natives.detachCar(vehicle);
				}
			}
			break;

		// Mafia 1 vehicle state added after MafiaC 2.2.0. The getters/setters throw when the car isn't spawned (and
		// damage throws when the data is invalid or from another model), so they're all guarded.
		case "v.roof":
			if (game.game == V_GAME_MAFIA_ONE) {
				try {
					if (vehicle.roof != value) {
						vehicle.roof = value;
					}
					setReportedVehicleState(vehicle, "roof", value);
				} catch (error) {
					console.warn(`[${thisResource.name}] Couldn't set roof on vehicle ${vehicle.id}: ${error.message}`);
				}
			}
			break;

		case "v.damage":
			if (game.game == V_GAME_MAFIA_ONE) {
				try {
					if (vehicle.damage != value) {
						vehicle.damage = value;
					}
					setReportedVehicleState(vehicle, "damage", value);
				} catch (error) {
					console.warn(`[${thisResource.name}] Couldn't set damage on vehicle ${vehicle.id}: ${error.message}`);
				}
			}
			break;

		case "v.beacons":
			if (game.game == V_GAME_MAFIA_ONE) {
				try {
					vehicle.beacons = value;
				} catch (error) {
					console.warn(`[${thisResource.name}] Couldn't set beacons on vehicle ${vehicle.id}: ${error.message}`);
				}
			}
			break;

		case "v.headlightScale":
			if (game.game == V_GAME_MAFIA_ONE) {
				try {
					vehicle.headlightScale = new Vec3(value.x, value.y, value.z);
				} catch (error) {
					console.warn(`[${thisResource.name}] Couldn't set headlight scale on vehicle ${vehicle.id}: ${error.message}`);
				}
			}
			break;

		// Properties with the same name as the key (without "v."), mostly Mafia. The setters can throw when the car
		// isn't spawned, so they're guarded.
		case "v.radioStation":
		case "v.beaconLeft":
		case "v.beaconRight":
		case "v.indicatorsEnabled":
		case "v.autoIndicators":
		case "v.brakeLights":
		case "v.autoBrakeLights":
		case "v.reverseLights":
		case "v.autoReverseLights":
		case "v.projectors":
		case "v.headlights":
		case "v.hood":
		case "v.wipers":
		case "v.horn":
		case "v.handlingMass":
		case "v.handlingEnginePower":
		case "v.handlingEngineTorque":
		case "v.handlingGearCount":
		case "v.handlingBrakeEfficiency":
		case "v.handlingHandbrakeEfficiency":
		case "v.handlingFuelTankCapacity":
		case "v.handlingFuelConsumption":
		case "v.fuel":
		case "v.speedLimit":
		case "v.alpha":
		case "v.tuning":
		case "v.plate":
		case "v.gear":
		case "v.wheelAngle":
		case "v.engineRPM":
		case "v.odometer":
		case "v.petrolTankHealth":
			try {
				if (typeof vehicle[key.substring(2)] != "undefined") {
					vehicle[key.substring(2)] = value;
				}
			} catch (error) {
				console.warn(`[${thisResource.name}] Couldn't set ${key.substring(2)} on vehicle ${vehicle.id}: ${error.message}`);
			}
			break;

		case "v.soundEnabled":
			if (typeof vehicle.setSoundEnabled == "function") {
				vehicle.setSoundEnabled(!!value);
			}
			break;

		// [value 1, value 2, value 3]
		case "v.customEngineValues":
			if (typeof vehicle.setCustomEngineValues == "function") {
				vehicle.setCustomEngineValues(value[0], value[1], value[2]);
			}
			break;

		case "v.transparency":
			if (typeof vehicle.setTransparency == "function") {
				vehicle.setTransparency(value);
			}
			break;

		case "v.handbrake":
			if (typeof vehicle.setHandbrake == "function") {
				vehicle.setHandbrake(!!value);
			}
			break;

		// The ones below are one-off actions. Whoever sets them removes them again shortly after, so they aren't
		// applied again when the vehicle streams in. Positions are [x, y, z].
		case "v.explode":
			if (game.game == V_GAME_MAFIA_ONE || game.game == V_GAME_MAFIA_TWO) {
				vehicle.explode();
			} else {
				vehicle.blow();
			}
			break;

		// [wheel ID (-1 for all), state]
		case "v.wheelStatus":
			if (typeof vehicle.setWheelStatus == "function") {
				if (value[0] == -1) {
					for (let i = 0; i <= vehicleWheelCount; i++) {
						vehicle.setWheelStatus(i, value[1]);
					}
				} else {
					vehicle.setWheelStatus(value[0], value[1]);
				}
			}
			break;

		// [door ID (-1 for all), state]
		case "v.doorStatus":
			if (typeof vehicle.setDoorStatus == "function") {
				if (value[0] == -1) {
					for (let i = 0; i <= vehicleDoorCount; i++) {
						vehicle.setDoorStatus(i, value[1]);
					}
				} else {
					vehicle.setDoorStatus(value[0], value[1]);
				}
			}
			break;

		case "v.removeUpgrade":
			if (typeof vehicle.removeUpgrade == "function") {
				vehicle.removeUpgrade(value);
			}
			break;

		case "v.cruiseSpeed":
			if (typeof vehicle.setCarCruiseSpeed == "function") {
				vehicle.setCarCruiseSpeed(value);
			}
			break;

		case "v.drivingStyle":
			if (typeof vehicle.setDrivingStyle == "function") {
				vehicle.setDrivingStyle(value);
			}
			break;

		case "v.carMission":
			if (typeof vehicle.setCarMission == "function") {
				vehicle.setCarMission(value);
			}
			break;

		case "v.carWander":
			if (typeof vehicle.carWanderRandomly == "function") {
				vehicle.carWanderRandomly();
			}
			break;

		case "v.driveTo":
			if (typeof vehicle.driveTo == "function") {
				vehicle.driveTo(value[0], value[1], value[2], vehicleDriveToSpeed);
			}
			break;

		case "v.enableGPS":
			if (typeof vehicle.enableGPS == "function") {
				vehicle.enableGPS();
			}
			break;

		case "v.removeTire":
			if (typeof vehicle.removeTire == "function") {
				vehicle.removeTire(value);
			}
			break;

		case "v.removeComponent":
			if (typeof vehicle.removeComponent == "function") {
				vehicle.removeComponent(value);
			}
			break;

		case "v.actState":
			if (typeof vehicle.setActState == "function") {
				vehicle.setActState(value);
			}
			break;

		case "v.gearShiftSound":
			if (typeof vehicle.playGearShiftSound == "function") {
				vehicle.playGearShiftSound();
			}
			break;

		// [window ID, open]
		case "v.windowOpen":
			if (typeof vehicle.setWindowOpen == "function") {
				vehicle.setWindowOpen(value[0], value[1]);
			}
			break;

		default:
			break;
	}
}

// ===========================================================================

// Mafia 1: roof and damage can change on the syncer's side (roof toggled, car crashed), so the syncer tells the
// server, which keeps v.roof/v.damage current. Otherwise a stream-in would put old data back on the car.
// Per vehicle id: the last roof/damage the server knows about, and when the damage was last checked.
let reportedVehicleState = {};

// Reading the damage builds the whole blob, so it's only checked this often (ms)
const vehicleDamageCheckInterval = 2000;

// Damage blobs are at most 65536 bytes (VEHICLEDAMAGE_MAX_SIZE), so this much base64
const maxVehicleDamageLength = 87384;

function setReportedVehicleState(vehicle, key, value) {
	if (typeof reportedVehicleState[vehicle.id] != "undefined") {
		reportedVehicleState[vehicle.id][key] = value;
	}
}

function reportVehicleStateChanges(vehicle) {
	try {
		let state = reportedVehicleState[vehicle.id];
		// IMPORTANT: The first time a car is seen, its state is only remembered. Without this, every car that streams in is reported
		// to the server as changed.
		if (typeof state == "undefined") {
			// Nothing stored yet means the car is as it spawned, so that's the starting point rather than a change
			let roof = vehicle.getData("v.roof");
			let damage = vehicle.getData("v.damage");
			state = {
				roof: (roof != null) ? roof : vehicle.roof,
				damage: (damage != null) ? damage : vehicle.damage,
				lastDamageCheck: Date.now(),
			};
			reportedVehicleState[vehicle.id] = state;
		}

		let roof = vehicle.roof;
		if (roof != state.roof) {
			state.roof = roof;
			triggerNetworkEvent("OnVehicleRoofChanged", vehicle.id, roof);
		}

		if (Date.now() - state.lastDamageCheck >= vehicleDamageCheckInterval) {
			state.lastDamageCheck = Date.now();

			let damage = vehicle.damage;
			if (damage != state.damage && damage.length <= maxVehicleDamageLength) {
				state.damage = damage;
				triggerNetworkEvent("OnVehicleDamageChanged", vehicle.id, damage);
			}
		}
	} catch (error) {
		// Not spawned yet
	}
}

addEventHandler("OnElementStreamOut", function (event, element) {
	if (element != null) {
		// IMPORTANT: IDs are used again for new elements. Without this cleanup, a new car or ped could get an old one's saved state,
		// and the lists keep growing.
		delete reportedVehicleState[element.id];
		delete appliedCarry[element.id];
		removeHandItem(element.id);
		delete appliedObjectScaleZ[element.id];
		delete vehicleCruiseControlState[element.id];
		delete vehicleDefaultHeadlightScale[element.id];
	}
});

// ===========================================================================

function applyObjectData(element, key, value) {
	if (value == null) {
		return;
	}

	switch (key) {
		case "v.scale":
			if (typeof element.matrix != "undefined" && game.game < V_GAME_GTA_IV) {
				let tempMatrix = element.matrix;
				tempMatrix.setScale(new Vec3(value.x, value.y, value.z));
				let tempPosition = element.position;
				element.matrix = tempMatrix;
				let basePosition = element.getData("v.objectPosition");
				if (basePosition != null) {
					// Moved by the server, so it's raised from there and not from where it is now
					tempPosition = new Vec3(basePosition.x, basePosition.y, basePosition.z + value.z);
				} else {
					// Only raise it by what changed, since the same scale can be applied more than once
					tempPosition.z += value.z - (appliedObjectScaleZ[element.id] || 0.0);
				}
				appliedObjectScaleZ[element.id] = value.z;
				element.position = tempPosition;
			}
			break;

		case "v.objectPosition":
			element.position = new Vec3(value.x, value.y, value.z + (appliedObjectScaleZ[element.id] || 0.0));
			break;

		default:
			break;
	}
}

// ===========================================================================

if (game.game == V_GAME_MAFIA_ONE) {
	addEventHandler("OnMapLoaded", function (event, mapName) {
		console.log(`[${thisResource.name}] OnMapLoaded: ${mapName}`);
		// Server doesn't receive a packet when a player's map loads, so we'll need to do it manually.
		triggerNetworkEvent("OnPlayerMapLoaded", mapName);
	});
}

// ===========================================================================

// The server changed or removed one of an element's data keys (see the top of server.js)
// IMPORTANT: This is how changes the server makes (engine, lights, locks, god mode and more) are seen right away. Without this, they
// only show after the element streams out and back in.
addNetworkHandler("v.data", function (elementId, key) {
	let element = getElementFromId(elementId);
	if (element == null) {
		return;
	}

	try {
		applyElementData(element, key, element.getData(key));
	} catch (error) {
		// Usually not spawned yet, and it's applied when it streams in
		console.warn(`[${thisResource.name}] Couldn't apply ${key} on element ${elementId}: ${error.message}`);
	}
});

// ===========================================================================

addNetworkHandler("v.sync", function (elementId) {
	syncElementProperties(elementId);
});

// ===========================================================================

// This is for Mafia 1 only.
addNetworkHandler("v.holsterWeapon", function (element) {
	console.log(`[${thisResource.name}] Attempting to force ped ${element} to holster weapon.`);

	if (typeof element == "number") {
		element = getElementFromId(element);
	}

	if (element == null) {
		console.warn(`[${thisResource.name}] Aborting ped.holsterWeapon() because ped is null.`);
		return false;
	}

	if (typeof element.holsterWeapon != "undefined") {
		if (element.holsterWeapon()) {
			console.log(`[${thisResource.name}] Forced ped ${element} to holster weapon.`);
		}
	}
});

// ===========================================================================

// Repairing is a one-off action rather than a property, so it stays a network event
addNetworkHandler("v.veh.repair", function (vehicle) {
	if (typeof vehicle == "number") {
		vehicle = getElementFromId(vehicle);
	}

	if (vehicle == null) {
		return false;
	}

	// Mafia 1 only has repair(), Mafia 2 has both, GTA only has fix()
	if (game.game == V_GAME_MAFIA_ONE) {
		vehicle.repair();
	} else {
		vehicle.fix();
	}
});

// ===========================================================================

// This is for GTA IV only. Changes the ticker text display in Star Junction (IRL Times Square)
addNetworkHandler("v.news", function (newsText) {
	if (game.game == V_GAME_GTA_IV) {
		natives.clearNewsScrollbar();
		natives.addStringToNewsScrollbar(newsText);
	}
});

// ===========================================================================

addNetworkHandler("v.interior", function (interior) {
	if (game.game == V_GAME_MAFIA_ONE) {
		// IMPORTANT: Mafia 1 has no interiors. Without this check, it fails there.
		return false;
	}

	localPlayer.interior = interior;
	game.cameraInterior = interior;
});

// ===========================================================================

addEventHandler("OnPedSpawn", function (event, ped) {
	// The game human was recreated, so anything carried before is gone
	if (ped != null) {
		delete appliedCarry[ped.id];
		if (ped != localPlayer) {
			syncElementProperties(ped);
		}
	}

	waitUntil(() => localPlayer != null, function () {
		syncElementProperties(localPlayer);
	});
});

// ===========================================================================

// Calls callback once condition() is true. No promise: the game never runs promise callbacks (.then), so they'd never fire
function waitUntil(condition, callback) {
	let interval = setInterval(() => {
		// Condition must be a function so it's re-checked every tick (a plain value never changes)
		// IMPORTANT: The interval below is only cleared once this is true. If it never is, the check runs until the resource stops, so
		// only wait for things that are sure to happen.
		if (!condition()) {
			return;
		}

		clearInterval(interval);
		callback();
	}, waitUntilInterval);
}

// ===========================================================================
