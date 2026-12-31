/**
 * @file server.js
 * @side server
 */

"use strict";

// ===========================================================================

let vehicleSpeedLimitOff = 1000.0; // v.speedLimit for no limit (keep the same as client.js)

// ===========================================================================

// IMPORTANT: Registers the server side of the custom events. Without a line here, triggering that event fails, and gamemodes that
// listen for it (crp-gamemode does) don't get it.
addEvent("OnPedEnteredSphereEx", 2);
addEvent("OnPedExitedSphereEx", 2);
addEvent("OnPedEnteredVehicleEx", 3); // Called when ped finishes entering vehicle
addEvent("OnPedExitedVehicleEx", 3); // Called when ped finishes exiting vehicle
addEvent("OnPedEnteringVehicleEx", 3); // Called when ped starts entering vehicle
addEvent("OnPedExitingVehicleEx", 3); // Called when ped starts exiting vehicle
addEvent("OnPedBusted", 1); // Called when police bust a player (immediately when invoked, will be too soon for when released from jail)
addEvent("OnPedEnterSniperMode", 1); // Called when ped starts aiming in sniper scope
addEvent("OnPedExitSniperMode", 1); // Called when ped stops aiming sniper scope, back to normal view
addEvent("OnPedChangeWeapon", 3); // Called on switch weapon
addEvent("OnPedChangeAmmo", 3); // Called when ammo changes for any reason (shooting, reloading, etc)
addEvent("OnPedDeathEx", 1); // Called when ped dies. Some games don't have onPedWasted yet. This one doesn't have killer or anything but it's better than nothing
addEvent("OnPlayerDeathEx", 1); // Called when a player dies. Some games don't have onPedWasted yet. This one doesn't have killer or anything but it's better than nothing
addEvent("OnPickupPickedUp", 2); // Called when a pickup is picked up
addEvent("OnVehicleLightsChanged", 2); // Called when vehicle lights are toggled
addEvent("OnVehicleSirenChanged", 2); // Called when vehicle siren is toggled
addEvent("OnVehicleLockChanged", 2); // Called when vehicle locked status is toggled
addEvent("OnVehicleTaxiLightChanged", 2); // Called when vehicle taxi light is toggled
addEvent("OnVehicleHealthChanged", 2); // Called when vehicle health changes
addEvent("OnVehicleRoofChanged", 2); // Called when a vehicle's roof is put up or down (Mafia 1)
addEvent("OnVehicleDamageChanged", 2); // Called when a vehicle's damage changes, with the new damage as base64 (Mafia 1)
addEvent("OnPlayerMapLoaded", 2); // Called when a map is loaded, used for Mafia 1

// ===========================================================================

// Clients aren't told when the server changes element data (until the next MafiaC update), so every setData for a key that
// v-fixes applies is followed by a "v.data" network event with the element ID and key. The client reads the value from the
// element data, which was sent first. Other resources have to do the same, or it's only applied on the next stream in:
//	element.setData("v.engine", true, true);
//	triggerNetworkEvent("v.data", null, element.id, "v.engine");
// Also needed after removeData for v.invincible, v.wander, v.tow and v.carry, since having no value means something there.

// ===========================================================================

// The vehicle's syncer says cruise control (v.speedLimit, Mafia 1) ended, from braking, crashing or the driver getting out
addNetworkHandler("OnVehicleCruiseControlCancelled", function (client, vehicleId) {
	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null || vehicle.type != ELEMENT_VEHICLE) {
		return;
	}

	// IMPORTANT: SECURITY. Only the player who syncs the vehicle may report on it. Without this check, any modified client could
	// control everyone's cars. The other handlers in this file have the same check for the same reason.
	if (vehicle.syncer != client) {
		return;
	}

	vehicle.setData("v.speedLimit", vehicleSpeedLimitOff, true);
	triggerNetworkEvent("v.data", null, vehicle.id, "v.speedLimit");
});

// ===========================================================================

addNetworkHandler("OnPedBusted", function (client, pedId) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	triggerEvent("OnPedBusted", ped, ped);
});

// ===========================================================================

addNetworkHandler("OnPedEnteredVehicleEx", function (client, pedId, vehicleId, seat) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return;
	}

	// IMPORTANT: The seat is stored here for other resources to read. Without this, they can't tell drivers from passengers.
	ped.setData("v.seat", seat);
	// MafiaC drops a carried object when the ped gets in a car
	if (ped.getData("v.carry") != null) {
		// IMPORTANT: Without this, the carried object is put back in the ped's hands while they're sitting in the car.
		ped.removeData("v.carry");
		triggerNetworkEvent("v.data", null, ped.id, "v.carry");
	}
	triggerEvent("OnPedEnteredVehicleEx", ped, ped, vehicle, seat);

	console.log(`[${thisResource.name}] Ped ${ped.id} entered vehicle ${vehicle.id} in seat ${seat}`);
});

// ===========================================================================

addNetworkHandler("OnPedExitedVehicleEx", function (client, pedId, vehicleId, seat) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	ped.removeData("v.seat");
	// MafiaC clients don't say which vehicle it was
	let vehicle = (vehicleId != null) ? getElementFromId(vehicleId) : null;
	triggerEvent("OnPedExitedVehicleEx", ped, ped, vehicle, (seat != null) ? seat : null);

	console.log(`[${thisResource.name}] Ped ${ped.id} exited vehicle ${(vehicle != null) ? vehicle.id : "(unknown)"}`);
});

// ===========================================================================

addNetworkHandler("OnPedEnteringVehicleEx", function (client, pedId, vehicleId, seat) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return;
	}

	triggerEvent("OnPedEnteringVehicleEx", ped, ped, vehicle, seat);
	console.log(`[${thisResource.name}] Ped ${ped.id} is entering vehicle ${vehicle.id} in seat ${seat}`);
});

// ===========================================================================

addNetworkHandler("OnPedExitingVehicleEx", function (client, pedId, vehicleId, seat) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return;
	}

	triggerEvent("OnPedExitingVehicleEx", ped, ped, vehicle, seat);
	console.log(`[${thisResource.name}] Ped ${ped.id} is exiting vehicle ${vehicle.id} in seat ${seat}`);
});

// ===========================================================================

addNetworkHandler("OnPedEnteredSphereEx", function (client, pedId, sphereId) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	let sphere = getElementFromId(sphereId);
	if (sphere == null) {
		return;
	}

	triggerEvent("OnPedEnteredSphereEx", ped, ped, sphere);
});

// ===========================================================================

addNetworkHandler("OnPedExitedSphereEx", function (client, pedId, sphereId) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	let sphere = getElementFromId(sphereId);
	if (sphere == null) {
		return;
	}

	triggerEvent("OnPedExitedSphereEx", ped, ped, sphere);
});

// ===========================================================================

addNetworkHandler("OnPedEnterSniperMode", function (client, pedId) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	triggerEvent("OnPedEnterSniperMode", ped, ped);
});

// ===========================================================================

addNetworkHandler("OnPedExitSniperMode", function (client, pedId) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	triggerEvent("OnPedExitSniperMode", ped, ped);
});

// ===========================================================================

addNetworkHandler("OnPedDeathEx", function (client, pedId) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	// MafiaC drops a carried object on death, so don't put it back when the ped streams in or respawns
	if (ped.getData("v.carry") != null) {
		ped.removeData("v.carry");
		triggerNetworkEvent("v.data", null, ped.id, "v.carry");
	}

	triggerEvent("OnPedDeathEx", ped, ped);

	if (ped.isType(ELEMENT_PLAYER)) {
		// IMPORTANT: v-spawn and gamemodes respawn players from this event. Without this, dead players stay dead.
		triggerEvent("OnPlayerDeathEx", client, client);
	}
});

// ===========================================================================

addNetworkHandler("OnPedChangeWeapon", function (client, pedId, newWeapon, oldWeapon) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	triggerEvent("OnPedChangeWeapon", ped, ped, newWeapon, oldWeapon);
});

// ===========================================================================

addNetworkHandler("OnPedChangeAmmo", function (client, pedId, newAmmo, oldAmmo) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	triggerEvent("OnPedChangeAmmo", ped, ped, newAmmo, oldAmmo);
});

// ===========================================================================

addNetworkHandler("OnPickupPickedUp", function (client, pedId, pickupId) {
	let ped = getElementFromId(pedId);
	if (ped == null) {
		return;
	}

	if (ped.syncer != client) {
		return;
	}

	let pickup = getElementFromId(pickupId);
	if (pickup == null) {
		return;
	}

	triggerEvent("OnPickupPickedUp", ped, ped, pickup);
});

// ===========================================================================

/*
addEventHandler("OnAddIVNetworkEvent", function (event, client, type, name, data, data2) {
	triggerNetworkEvent("ReceiveIVNetworkEvent", null, type, name, data, data2, client.index);
});
*/

// ===========================================================================

addNetworkHandler("OnVehicleHealthChanged", function (client, vehicleId, oldHealth, newHealth) {
	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return false;
	}

	if (vehicle.syncer != client) {
		return false;
	}

	vehicle.setData("v.health", newHealth, true);
	triggerNetworkEvent("v.data", null, vehicle.id, "v.health");
	triggerEvent("OnVehicleHealthChanged", vehicle, vehicle, oldHealth, newHealth);
});

// ===========================================================================

addNetworkHandler("OnVehicleLightsChanged", function (client, vehicleId, state) {
	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return false;
	}

	if (vehicle.syncer != client) {
		return false;
	}

	//vehicle.setData("v.lights", state, true);
	//triggerEvent("OnVehicleLightsChanged", vehicle, vehicle, state);
});

// ===========================================================================

addNetworkHandler("OnVehicleSirenChanged", function (client, vehicleId, state) {
	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return false;
	}

	if (vehicle.syncer != client) {
		return false;
	}

	vehicle.setData("v.siren", state, true);
	triggerNetworkEvent("v.data", null, vehicle.id, "v.siren");
	triggerEvent("OnVehicleSirenChanged", vehicle, vehicle, state);
});

// ===========================================================================

addNetworkHandler("OnVehicleLockChanged", function (client, vehicleId, state) {
	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return false;
	}

	if (vehicle.syncer != client) {
		return false;
	}

	vehicle.setData("v.locked", state, true);
	triggerNetworkEvent("v.data", null, vehicle.id, "v.locked");
	triggerEvent("OnVehicleLockChanged", vehicle, vehicle, state);
});

// ===========================================================================

addNetworkHandler("OnVehicleTaxiLightChanged", function (client, vehicleId, state) {
	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return false;
	}

	if (vehicle.syncer != client) {
		return false;
	}

	vehicle.setData("v.taxiLight", state, true);
	triggerNetworkEvent("v.data", null, vehicle.id, "v.taxiLight");
	triggerEvent("OnVehicleTaxiLightChanged", vehicle, vehicle, state);
});

// ===========================================================================

addNetworkHandler("OnVehicleHazardLightsChanged", function (client, vehicleId, state) {
	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return false;
	}

	if (vehicle.syncer != client) {
		return false;
	}

	vehicle.setData("v.hazardLights", state, true);
	triggerNetworkEvent("v.data", null, vehicle.id, "v.hazardLights");
	triggerEvent("OnVehicleHazardLightsChanged", vehicle, vehicle, state);
});

// ===========================================================================

addNetworkHandler("OnVehicleInteriorLightChanged", function (client, vehicleId, state) {
	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return false;
	}

	if (vehicle.syncer != client) {
		return false;
	}

	vehicle.setData("v.interiorLight", state, true);
	triggerNetworkEvent("v.data", null, vehicle.id, "v.interiorLight");
	triggerEvent("OnVehicleInteriorLightChanged", vehicle, vehicle, state);
});

// ===========================================================================

addNetworkHandler("OnVehicleRoofChanged", function (client, vehicleId, state) {
	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return false;
	}

	if (vehicle.syncer != client) {
		return false;
	}

	// IMPORTANT: SECURITY. The value comes from a client and is sent to everyone. Without this check, a modified client could send
	// anything through it.
	if (typeof state != "boolean") {
		return false;
	}

	vehicle.setData("v.roof", state, true);
	triggerNetworkEvent("v.data", null, vehicle.id, "v.roof");
	triggerEvent("OnVehicleRoofChanged", vehicle, vehicle, state);
});

// ===========================================================================

// Damage blobs are at most 65536 bytes (VEHICLEDAMAGE_MAX_SIZE), so this much base64
const maxVehicleDamageLength = 87384;

addNetworkHandler("OnVehicleDamageChanged", function (client, vehicleId, damage) {
	let vehicle = getElementFromId(vehicleId);
	if (vehicle == null) {
		return false;
	}

	if (vehicle.syncer != client) {
		return false;
	}

	// It comes from a client and usually ends up in a database, so only plain base64 gets through
	if (typeof damage != "string" || damage.length == 0 || damage.length > maxVehicleDamageLength || !/^[A-Za-z0-9+/]+={0,2}$/.test(damage)) {
		console.warn(`[${thisResource.name}] Ignoring invalid damage for vehicle ${vehicle.id} from ${client.name}`);
		return false;
	}

	// NOTE: Resources that save vehicles can use the OnVehicleDamageChanged event below to keep the newest damage.
	// This is the damage the car already has, so it's only stored for stream in. Applying it live could undo newer damage
	// on the syncer's side, so there's no v.data event for it.
	vehicle.setData("v.damage", damage, true);
	triggerEvent("OnVehicleDamageChanged", vehicle, vehicle, damage);
});

// ===========================================================================

addNetworkHandler("OnPlayerMapLoaded", function (client, mapName) {
	console.log(`[${thisResource.name}] OnPlayerMapLoaded: ${client.name} has loaded map: ${mapName}`);
	triggerEvent("OnPlayerMapLoaded", client, client, mapName);
});
