/**
 * @file client.js
 * @side client
 * @see symbols/v-lookat-client.md for symbol and line-range map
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

// WARNING: This resource is VERY buggy on GTA 3 and Vice City. I haven't had a chance to finish tweaking it.
// You will often find yourself unable to aim or punch. I'll try to fix this soon ;)

// GTA 3 and Vice City do not have "look" functions like SA has, so I made this work by using ped.pointGunAt()
// and since it only accepts an element (not a position), it spawns a client-side invisible object (just placed in another dimension) and
// moves it around to be aligned with the camera to world calculation, and ped.pointGunAt() can be used with that.
// Without a weapon it looks cool and they will turn their upper body and/or head to look at the object's position

// Oh, and it works fine on GTA SA but sometimes the head moves a little fast.

// ----------------------------------------------------------------------------

// Config
let headLookSendInterval = 2000; // GTA SA and Mafia 2: milliseconds between look updates sent to the server
let lookDistance = 20.0; // How far in front of the camera the look position is

// Mafia 1: heads only turn while the ped is in a vehicle and the player is in first person (v-firstperson)
let mafiaOneFirstPersonResourceName = "v-firstperson";
let mafiaOneSendInterval = 250; // Milliseconds between look updates sent to the server
let mafiaOneHeadYawLimit = 75.0; // Degrees the head can turn from the vehicle's front
let mafiaOneHeadPitchLimit = 40.0;
let mafiaOneHeadYawSign = 1.0; // -1 if heads turn the wrong way
let mafiaOneHeadPitchSign = 1.0;
let mafiaOneHeadSmoothing = 10.0; // How fast heads catch up to the look (higher is faster)

// ----------------------------------------------------------------------------

let aimObjects = new Array(256);
let centerCameraPos = null;
let lookAtPos = null;
let syncTimer = null;

let mafiaOneFirstPersonResource = null;
let mafiaOneLookSent = false; // Whether the other players currently have a look from us to clear
let mafiaOneHeadLooks = {}; // Ped id -> { position, yaw, pitch }

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceReady", thisResource, function (event, resource) {
	if (game.game != V_GAME_GTA_SA && game.game != V_GAME_MAFIA_ONE && game.game != V_GAME_MAFIA_TWO) {
		event.preventDefault();
		// IMPORTANT: Stops on games where this doesn't work. Without this, the timer below calls functions that those games don't
		// have.
		thisResource.stop();
		return false;
	}

	syncTimer = setInterval(sendHeadLook, (game.game == V_GAME_MAFIA_ONE) ? mafiaOneSendInterval : headLookSendInterval);
});

// ----------------------------------------------------------------------------

// IMPORTANT: Stops the timer and puts heads back to straight ahead. Without this, Mafia 1 heads stay turned after the resource
// stops.
bindEventHandler("OnResourceStop", thisResource, function (event, resource) {
	clearInterval(syncTimer);

	if (game.game == V_GAME_MAFIA_ONE) {
		for (let pedId in mafiaOneHeadLooks) {
			let ped = getElementFromId(Number(pedId));
			if (ped != null && typeof ped.setHeadLook == "function") {
				ped.setHeadLook(0.0, 0.0);
			}
		}
		mafiaOneHeadLooks = {};
	}

	collectAllGarbage();
});

// ----------------------------------------------------------------------------

// Only Mafia 1 turns heads every frame. The other games get their look position in sendHeadLook, when it's used
if (game.game == V_GAME_MAFIA_ONE) {
	addEventHandler("OnProcess", function (event, deltaTime) {
		// The local look comes from v-firstperson, only while it's on and the player is in a vehicle
		lookAtPos = null;
		try {
			if (
				localPlayer != null
				&& localPlayer.vehicle != null
				&& mafiaOneFirstPersonResource != null
				&& mafiaOneFirstPersonResource.isStarted
				&& mafiaOneFirstPersonResource.isReady
			) {
				if (mafiaOneFirstPersonResource.exports.isEnabled()) {
					let position = mafiaOneFirstPersonResource.exports.getLookPosition();
					if (position != null) {
						lookAtPos = new Vec3(position[0], position[1], position[2]);
					}
				}
			}
		} catch (error) {
			// The local player isn't spawned (respawning, changing skin)
		}

		// The local ped's head is turned here directly, not through the network
		if (localPlayer != null) {
			if (lookAtPos != null) {
				if (mafiaOneHeadLooks[localPlayer.id] == null) {
					mafiaOneHeadLooks[localPlayer.id] = { position: lookAtPos, yaw: 0.0, pitch: 0.0 };
				} else {
					mafiaOneHeadLooks[localPlayer.id].position = lookAtPos;
				}
			} else if (mafiaOneHeadLooks[localPlayer.id] != null) {
				mafiaOneHeadLooks[localPlayer.id].position = null;
			}
		}

		// Ease every head toward its look, straight ahead when it has none or isn't in a vehicle
		// IMPORTANT: Uses the frame time so heads turn at the same speed at any FPS. Without the limit of 1.0, a slow frame turns the
		// head past its target and it starts to shake.
		let step = Math.min(1.0, mafiaOneHeadSmoothing * deltaTime);
		for (let pedId in mafiaOneHeadLooks) {
			let look = mafiaOneHeadLooks[pedId];
			let ped = getElementFromId(Number(pedId));
			if (ped == null || typeof ped.setHeadLook != "function") {
				delete mafiaOneHeadLooks[pedId];
				continue;
			}

			// A ped that isn't spawned here (streamed out, respawning) throws on vehicle and getBonePosition.
			// Uncaught, that would end this handler every frame and stop every other head from turning too.
			try {
				if (!processMafiaOneHeadLook(ped, look, step)) {
					delete mafiaOneHeadLooks[pedId];
				}
			} catch (error) {
			}
		}
	});
}

// ----------------------------------------------------------------------------

// Eases one ped's head toward its look. Returns false once it's back to straight ahead with nothing to look at
function processMafiaOneHeadLook(ped, look, step) {
	let targetYaw = 0.0;
	let targetPitch = 0.0;
	if (look.position != null && ped.vehicle != null) {
		let neck = ped.getBonePosition("neck");
		if (neck != null) {
			// Yaw 0 faces +Z, yaw 90 faces +X
			let x = look.position.x - neck.x;
			let y = look.position.y - neck.y;
			let z = look.position.z - neck.z;
			let front = ped.vehicle.rotationFront;
			targetYaw = (Math.atan2(x, z) - Math.atan2(front.x, front.z)) * (180.0 / Math.PI);
			// IMPORTANT: Brings the angle back to between -180 and 180. Without this, a head can turn the long way around when the car
			// faces certain directions.
			targetYaw = (((targetYaw % 360.0) + 540.0) % 360.0) - 180.0;
			targetYaw = Math.min(Math.max(targetYaw, -mafiaOneHeadYawLimit), mafiaOneHeadYawLimit);
			targetPitch = Math.atan2(y, Math.sqrt((x * x) + (z * z))) * (180.0 / Math.PI);
			targetPitch = Math.min(Math.max(targetPitch, -mafiaOneHeadPitchLimit), mafiaOneHeadPitchLimit);
		}
	}

	look.yaw += (targetYaw - look.yaw) * step;
	look.pitch += (targetPitch - look.pitch) * step;

	if (look.position == null && Math.abs(look.yaw) < 0.05 && Math.abs(look.pitch) < 0.05) {
		ped.setHeadLook(0.0, 0.0);
		return false;
	}

	// The look is kept in degrees, setHeadLook takes radians
	ped.setHeadLook(look.yaw * mafiaOneHeadYawSign * (Math.PI / 180.0), look.pitch * mafiaOneHeadPitchSign * (Math.PI / 180.0));
	return true;
}

// ----------------------------------------------------------------------------

addNetworkHandler("v.p.lookat", function (ped, position) {
	// The local ped's head look is applied directly, not through here
	// IMPORTANT: The ped may not exist here (too far away or gone). Without this check, using it below fails.
	if (typeof ped == "undefined" || ped == null || ped == localPlayer) {
		return;
	}

	if (game.game == V_GAME_MAFIA_ONE) {
		// A null position is the player leaving first person or their vehicle, the head eases back in OnProcess
		if (mafiaOneHeadLooks[ped.id] != null) {
			mafiaOneHeadLooks[ped.id].position = position;
		} else if (position != null) {
			mafiaOneHeadLooks[ped.id] = { position: position, yaw: 0.0, pitch: 0.0 };
		}
		return;
	}

	if (game.game == V_GAME_MAFIA_TWO) {
		if (typeof ped.lookAt != "function") {
			return;
		}

		// Mafia 2's look is a command of its own, so leave peds that are busy driving or aiming alone
		if (ped.vehicle == null && !ped.aiming) {
			ped.lookAt(position);
		}
		return;
	}

	ped.lookAt(position, 3000);
});

// ----------------------------------------------------------------------------

function sendHeadLook() {
	if (localPlayer == null) {
		return;
	}

	if (game.game == V_GAME_MAFIA_ONE) {
		// Picks up v-firstperson when it starts (or restarts) after this resource
		if (mafiaOneFirstPersonResource == null || !mafiaOneFirstPersonResource.isStarted) {
			mafiaOneFirstPersonResource = findResourceByName(mafiaOneFirstPersonResourceName);
		}

		// The local ped's head is turned in OnProcess, this only tells everyone else
		if (lookAtPos != null) {
			triggerNetworkEvent("v.p.lookat", localPlayer, lookAtPos);
			mafiaOneLookSent = true;
		// IMPORTANT: Tells the others once that the look ended. Without this, everyone keeps seeing the head turned to where it last
		// looked.
		} else if (mafiaOneLookSent) {
			triggerNetworkEvent("v.p.lookat", localPlayer, null);
			mafiaOneLookSent = false;
		}
		return;
	}

	if (game.game == V_GAME_MAFIA_TWO) {
		// Only MafiaC clients built from the m2 branch have these
		if (typeof game.getCameraPosition != "function" || typeof game.getCameraDirection != "function") {
			return;
		}

		// Mafia 2 has no screen to world, but the camera's own direction is the same thing
		let cameraPosition = game.getCameraPosition();
		let cameraDirection = game.getCameraDirection();
		lookAtPos = new Vec3(
			cameraPosition.x + (cameraDirection.x * lookDistance),
			cameraPosition.y + (cameraDirection.y * lookDistance),
			cameraPosition.z + (cameraDirection.z * lookDistance)
		);
	} else {
		centerCameraPos = getWorldFromScreenPosition(new Vec3(game.width / 2, game.height / 2, 0));
		lookAtPos = getWorldFromScreenPosition(new Vec3(game.width / 2, game.height / 2, centerCameraPos.distance(localPlayer.position) + lookDistance));
	}

	if (lookAtPos == null) {
		return;
	}

	// The local ped's head is turned here directly, not through the network
	if (game.game == V_GAME_MAFIA_TWO) {
		if (typeof localPlayer.lookAt == "function" && localPlayer.vehicle == null && !localPlayer.aiming) {
			localPlayer.lookAt(lookAtPos);
		}
	} else {
		localPlayer.lookAt(lookAtPos, 3000);
	}

	triggerNetworkEvent("v.p.lookat", localPlayer, lookAtPos);
}

// ----------------------------------------------------------------------------
