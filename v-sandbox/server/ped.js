/**
 * @file ped.js — Changes to peds are made by setting element data (v.* keys), which v-fixes applies on e...
 * @side server
 */

// ----------------------------------------------------------------------------

// Changes to peds are made by setting element data (v.* keys), which v-fixes applies on every client, both when it's
// set and when the ped streams in. One-off actions are removed again after actionDataRemoveDelay (config.js), so they
// aren't applied again on stream-in.

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.add`, function (client, modelId, position, heading) {
	if (server.game == V_GAME_MAFIA_ONE || server.game == V_GAME_MAFIA_TWO) {
		game.createPed(modelId, position, heading);
		return;
	}

	let civilian = game.createCivilian(modelId, position);
	civilian.heading = heading;
	addToWorld(civilian);
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.wander`, function (client, civilianIds, wanderPath) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		// IMPORTANT: The IDs come from a client and the ped can already be gone. Without this check, one missing ped causes an error
		// and the rest of the list is skipped.
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.wander`, wanderPath, true);
		// IMPORTANT: Tells clients to apply the value now. Without this, the change is only seen by players the ped streams in for
		// later. This is needed after every setData of a v.* key.
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.wander`);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.stay`, function (client, civilianIds, stayState) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.stayInSamePlace`, stayState, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.stayInSamePlace`);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.follow`, function (client, civilianIds, entityId) {
	civilianIds.forEach((civilianId) => {
		getElementFromId(civilianId).setData(`sb.c.following`, entityId, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.defend`, function (client, civilianIds, entity) {
	civilianIds.forEach((civilianId) => {
		getElementFromId(civilianId).setData(`sb.c.defending`, entity, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.facing`, function (client, civilianIds, entity) {
	civilianIds.forEach((civilianId) => {
		getElementFromId(civilianId).setData(`sb.c.facing`, entity, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.walkfwd`, function (client, civilianIds, distance) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		let position = getPosInFrontOfPos(civilian.position, civilian.heading, distance);
		civilian.setData(`v.walkTo`, [position.x, position.y, position.z], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.walkTo`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.walkTo`) != null) {
				civilian.removeData(`v.walkTo`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.runfwd`, function (client, civilianIds, distance) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		let position = getPosInFrontOfPos(civilian.position, civilian.heading, distance);
		civilian.setData(`v.runTo`, [position.x, position.y, position.z], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.runTo`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.runTo`) != null) {
				civilian.removeData(`v.runTo`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.sprintfwd`, function (client, civilianIds, distance) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		let position = getPosInFrontOfPos(civilian.position, civilian.heading, distance);
		civilian.setData(`v.sprintTo`, [position.x, position.y, position.z], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.sprintTo`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.sprintTo`) != null) {
				civilian.removeData(`v.sprintTo`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.walkto`, function (client, civilianIds, position) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.walkTo`, [position.x, position.y, position.z], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.walkTo`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.walkTo`) != null) {
				civilian.removeData(`v.walkTo`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.lookat`, function (client, civilianIds, position, duration) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.lookAt`, [position.x, position.y, position.z, duration], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.lookAt`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.lookAt`) != null) {
				civilian.removeData(`v.lookAt`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.runto`, function (client, civilianIds, position) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.runTo`, [position.x, position.y, position.z], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.runTo`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.runTo`) != null) {
				civilian.removeData(`v.runTo`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.sprintto`, function (client, civilianIds, position) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.sprintTo`, [position.x, position.y, position.z], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.sprintTo`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.sprintTo`) != null) {
				civilian.removeData(`v.sprintTo`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.crouch`, function (client, civilianIds, crouchState) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.crouching`, crouchState, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.crouching`);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.threat.add`, function (client, civilianIds, threatId) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.threatSearch`, threatId, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.threatSearch`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.threatSearch`) != null) {
				civilian.removeData(`v.threatSearch`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.threat.clr`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.clearThreatSearch`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.clearThreatSearch`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.clearThreatSearch`) != null) {
				civilian.removeData(`v.clearThreatSearch`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.stats`, function (client, civilianIds, pedStat) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.pedStats`, pedStat, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.pedStats`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.pedStats`) != null) {
				civilian.removeData(`v.pedStats`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.skin`, function (client, civilianIds, skinId) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		// Synced by the server
		civilian.modelIndex = skinId;
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.pos`, function (client, civilianIds, position) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		// Only the syncer applies it (in v-fixes)
		civilian.setData(`v.position`, position, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.position`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.position`) != null) {
				civilian.removeData(`v.position`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.aimat`, function (client, civilianIds, elementId) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.pointGunAt`, elementId, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.pointGunAt`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.pointGunAt`) != null) {
				civilian.removeData(`v.pointGunAt`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.warpintoveh`, function (client, civilianIds, vehicle, seatID) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null || vehicle == null) {
			return;
		}

		civilian.setData(`v.warpIntoVehicle`, [vehicle.id, seatID], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.warpIntoVehicle`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.warpIntoVehicle`) != null) {
				civilian.removeData(`v.warpIntoVehicle`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.enterveh`, function (client, civilianIds, vehicle, driver) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null || vehicle == null) {
			return;
		}

		civilian.setData(`v.enterVehicle`, [vehicle.id, driver], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.enterVehicle`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.enterVehicle`) != null) {
				civilian.removeData(`v.enterVehicle`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.exitveh`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.exitVehicle`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.exitVehicle`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.exitVehicle`) != null) {
				civilian.removeData(`v.exitVehicle`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.god`, function (client, civilianIds, godMode) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.invincible`, godMode, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.invincible`);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.hailtaxi`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.hailTaxi`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.hailTaxi`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.hailTaxi`) != null) {
				civilian.removeData(`v.hailTaxi`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.resurrect`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.resurrect`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.resurrect`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.resurrect`) != null) {
				civilian.removeData(`v.resurrect`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.del`, function (client, civilians) {
	civilians.forEach(function (civilian) {
		destroyElement(civilian);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.gun`, function (client, civilianIds, weaponId, ammo, holdGun) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		// v-fixes calls giveWeapon(weapon, ammo, holdGun) with these
		if (server.game == V_GAME_MAFIA_ONE) {
			civilian.setData(`v.weapon`, [weaponId, holdGun, ammo], true);
			triggerNetworkEvent(`v.data`, null, civilian.id, `v.weapon`);
		} else {
			civilian.setData(`v.weapon`, [weaponId, ammo, 0, holdGun], true);
			triggerNetworkEvent(`v.data`, null, civilian.id, `v.weapon`);
		}
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.nogun`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		// So it isn't given back when the ped streams in
		if (civilian.getData(`v.weapon`) != null) {
			civilian.removeData(`v.weapon`);
		}

		civilian.setData(`v.clearWeapons`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.clearWeapons`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.clearWeapons`) != null) {
				civilian.removeData(`v.clearWeapons`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.walkstyle`, function (client, civilianIds, walkStyle) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		// GTA IV uses anim group names, the others use IDs
		civilian.setData(`v.walkStyle`, (isNaN(walkStyle)) ? walkStyle : Number(walkStyle), true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.walkStyle`);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.jump`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.jump`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.jump`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.jump`) != null) {
				civilian.removeData(`v.jump`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.stamina`, function (client, civilianIds, stamina) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		// Changes while running, so it's applied once instead of again on stream-in
		civilian.setData(`v.stamina`, stamina, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.stamina`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.stamina`) != null) {
				civilian.removeData(`v.stamina`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.staminadur`, function (client, civilianIds, staminaDuration) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.staminaDuration`, staminaDuration, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.staminaDuration`);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.torsorot`, function (client, civilianIds, rotation) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.torsoRotation`, rotation, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.torsoRotation`);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.armour`, function (client, civilianIds, armour) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.armour`, armour, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.armour`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.armour`) != null) {
				civilian.removeData(`v.armour`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.coll`, function (client, civilianIds, collisionsEnabled) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.collisions`, collisionsEnabled, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.collisions`);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.waitstate`, function (client, civilianIds, waitState, time) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.waitState`, [waitState, time], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.waitState`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.waitState`) != null) {
				civilian.removeData(`v.waitState`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.scale`, function (client, civilianIds, scale) {
	civilianIds.forEach(function (civilianId) {
		getElementFromId(civilianId).setData(`sb.scale`, scale, true);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.syncer`, function (client, civilianIds, targetClient) {
	civilianIds.forEach(function (civilianId) {
		getElementFromId(civilianId).setSyncer(targetClient.index, true);
	});
});

// ----------------------------------------------------------------------------

addEventHandler((server.game == V_GAME_MAFIA_TWO) ? `OnPedDeath` : `OnPedWasted`, function (event, ped) {
	// IMPORTANT: Only removes dead NPCs. Without this check, players' own peds are destroyed 7.5 seconds after they die, even if
	// they've respawned.
	if (!ped.isType(ELEMENT_PLAYER)) {
		setTimeout(destroyElement, 7500, ped);
	}
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.carry`, function (client, civilianIds, model, x, y, z) {
	// v-fixes carries it (and puts it back when the ped streams in)
	civilianIds.forEach(function (civilianId) {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		if (model == null) {
			if (civilian.getData(`v.carry`) != null) {
				civilian.removeData(`v.carry`);
				triggerNetworkEvent(`v.data`, null, civilian.id, `v.carry`);
			}
		} else {
			civilian.setData(`v.carry`, [model, x, y, z], true);
			triggerNetworkEvent(`v.data`, null, civilian.id, `v.carry`);
		}
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.anim`, function (client, civilianIds, animName) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.anim`, animName, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.anim`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.anim`) != null) {
				civilian.removeData(`v.anim`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.animstop`, function (client, civilianIds, animName) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		// true stops any animation
		civilian.setData(`v.stopAnim`, (animName != null) ? animName : true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.stopAnim`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.stopAnim`) != null) {
				civilian.removeData(`v.stopAnim`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.kill`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.kill`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.kill`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.kill`) != null) {
				civilian.removeData(`v.kill`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.revive`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.revive`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.revive`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.revive`) != null) {
				civilian.removeData(`v.revive`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.holster`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		// Handled by v-fixes
		triggerNetworkEvent(`v.holsterWeapon`, null, civilianId);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.dropgun`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.dropWeapon`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.dropWeapon`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.dropWeapon`) != null) {
				civilian.removeData(`v.dropWeapon`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.reload`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.reloadWeapon`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.reloadWeapon`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.reloadWeapon`) != null) {
				civilian.removeData(`v.reloadWeapon`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.takegun`, function (client, civilianIds, weaponId) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.takeWeapon`, weaponId, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.takeWeapon`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.takeWeapon`) != null) {
				civilian.removeData(`v.takeWeapon`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.headvisible`, function (client, civilianIds, state) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.headVisible`, state, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.headVisible`);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.hat`, function (client, civilianIds, state) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.hatVisible`, state, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.hatVisible`);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.prop`, function (client, civilianIds, propertyId, value) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.property`, [propertyId, value], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.property`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.property`) != null) {
				civilian.removeData(`v.property`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.grenade`, function (client, civilianIds, position) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.throwGrenade`, [position.x, position.y, position.z], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.throwGrenade`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.throwGrenade`) != null) {
				civilian.removeData(`v.throwGrenade`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.breath`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.breath`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.breath`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.breath`) != null) {
				civilian.removeData(`v.breath`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.behavior`, function (client, civilianIds, behavior) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.behavior`, behavior, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.behavior`);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.shootat`, function (client, civilianIds, position) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.shootAt`, [position.x, position.y, position.z], true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.shootAt`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.shootAt`) != null) {
				civilian.removeData(`v.shootAt`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------

addNetworkHandler(`sb.c.stop`, function (client, civilianIds) {
	civilianIds.forEach((civilianId) => {
		let civilian = getElementFromId(civilianId);
		if (civilian == null) {
			return;
		}

		civilian.setData(`v.stopTask`, true, true);
		triggerNetworkEvent(`v.data`, null, civilian.id, `v.stopTask`);
		setTimeout(function () {
			if (civilian.id != -1 && civilian.getData(`v.stopTask`) != null) {
				civilian.removeData(`v.stopTask`);
			}
		}, actionDataRemoveDelay);
	});
});

// ----------------------------------------------------------------------------
