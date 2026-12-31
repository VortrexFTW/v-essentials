/**
 * @file client.js
 * @side client
 */

"use strict";

// ----------------------------------------------------------------------------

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

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStart", thisResource, function(event, resource) {
	if (game.game == V_GAME_MAFIA_ONE) {
		console.warn(`[${thisResource.name}] This resource does not work on Mafia 1, which has it's own passenger entry mechanism`);
		event.preventDefault();
		// IMPORTANT: Stops here on Mafia 1 so the key is never bound. Without this, G runs code made for the other games.
		return false;
	}

	bindKey(SDLK_g, KEYSTATE_UP, enterVehicleAsPassenger);
});

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStop", thisResource, function(event, resource) {
	unbindKey(SDLK_g);
});

// ----------------------------------------------------------------------------

// In case other resources want to use this
exportFunction("enterPassenger", enterVehicleAsPassenger);
addNetworkHandler("v.passenger", function(pedId) { enterVehicleAsPassenger(getElementFromId(pedId)); });

// ----------------------------------------------------------------------------

function enterVehicleAsPassenger(ped = localPlayer) {
	if (ped == null) {
		// IMPORTANT: There's no player ped before spawning. Without this check, pressing G then fails on ped.vehicle.
		return false;
	}

	if (ped.vehicle == null) {
		let vehicle = getClosestVehicle(localPlayer.position);
		if (vehicle != null) {
			if (game.game == V_GAME_GTA_SA) {
				// GTA SA crashes when entering as passenger, just warp directly into the car instead
				for (let seatIndex = 1; seatIndex < 8; seatIndex++) { //seat index starts from 1
					if (vehicle.getOccupant(seatIndex) === null) {
						localPlayer.warpIntoVehicle(vehicle, seatIndex);
						break;
					}
				}
			} else if (game.game <= V_GAME_GTA_VC) {
				localPlayer.enterVehicle(vehicle, false);
			} else if (game.game == V_GAME_MAFIA_TWO) {
				// Mafia 2 has no passenger entry of its own, so walk to the first free passenger seat (0 is the driver)
				// IMPORTANT: Only cars this close can be entered. Without this limit, the player walks to the nearest car no matter how
				// far away it is.
				if (vehicle.position.distance(ped.position) > 6.0) {
					return false;
				}

				for (let seatIndex = 1; seatIndex < vehicle.seatCount; seatIndex++) {
					if (vehicle.getOccupant(seatIndex) == null) {
						ped.enterVehicle(vehicle, seatIndex);
						break;
					}
				}
			} else if (game.game == V_GAME_GTA_IV) {
				let seatOffsets = [
					new Vec3(1.0, 0.0, 0.0),
					new Vec3(-1.0, -0.3, 0.0),
					new Vec3(1.0, -0.3, 0.0)
				];

				let closestSeat = seatOffsets.filter((offset, i) => {
					console.log(`Checking seat ${i + 1}`);
					natives.isCarPassengerSeatFree(vehicle, i + 1);
				})
					.reduce((i, j) => {
						(natives.getOffsetFromCarInWorldCoords(
							vehicle,
							seatOffsets.findIndex(seat => seat == i) + 1
						).distance(ped.position) < natives.getOffsetFromCarInWorldCoords(
							vehicle,
							seatOffsets.findIndex(seat => seat == j) + 1
						).distance(ped.position)) ? i : j;
					});

				// IMPORTANT: Stops GTA IV from taking the player out of the car again by itself.
				natives.disablePlayerAutoVehicleExit(ped, true);
				natives.taskEnterCarAsPassenger(ped, vehicle, 5000, seatOffsets.findIndex(seat => seat == closestSeat) + 1);
			}
		}
	}
}

// ----------------------------------------------------------------------------

function getClosestVehicle(pos) {
	// IMPORTANT: The null at the end is the result when there are no vehicles at all. Without it, reduce throws an error on an empty
	// list.
	return getElementsByType(ELEMENT_VEHICLE).reduce((i, j) => (i != null && i.position.distance(pos) < j.position.distance(pos)) ? i : j, null);
}

// ----------------------------------------------------------------------------
