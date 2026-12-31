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

let hudEnabled = true;
let chatEnabled = true;
let chatHidden = false;

// Mafia 1 HUD items hidden/shown by the HUD toggle
let mafiaOneHUDItems = {
	speedometer: true,
	health: true,
	timer: true,
	crosshair: true,
	compass: true,
	lockpick: true,
	map: true,
	cardamage: true,
	refuel: true,
	radar: true,
	ammo: true,
};

// ----------------------------------------------------------------------------

let mafiaOneHUDItemMask = 0;

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceStart", thisResource, function (event, resource) {
	// Mafia 2 has no way to hide its HUD yet, only the chat
	// IMPORTANT: Not every game has this function. Without this check, the handler fails there and none of the keys below get bound.
	if (typeof setHUDEnabled == "function") {
		setHUDEnabled(hudEnabled);
	}

	// Mafia 1 hides HUD items individually, so combine the configured ones into a mask
	if (typeof mafia != "undefined" && typeof mafia.hud != "undefined") {
		let itemFlags = {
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

		for (let name in itemFlags) {
			if (mafiaOneHUDItems[name] == true) {
				// IMPORTANT: Each HUD item is one bit, and this adds it to the ones already in the mask. Using a plain = instead would
				// keep only the last item.
				mafiaOneHUDItemMask |= itemFlags[name];
			}
		}

		if (mafiaOneHUDItemMask != 0) {
			mafia.hud.setItemVisible(mafiaOneHUDItemMask, hudEnabled);
		}
	}

	setChatWindowEnabled(chatEnabled);
	bindKey(SDLK_F7, KEYSTATE_UP, toggleHUD);
	bindKey(SDLK_F8, KEYSTATE_UP, toggleChatBox);
	bindKey(SDLK_TAB, KEYSTATE_DOWN, hideChatBox);
	bindKey(SDLK_TAB, KEYSTATE_UP, showChatBox);
});

// ----------------------------------------------------------------------------

// IMPORTANT: Gives the keys back when the resource stops. Without this, they stay bound to functions that no longer exist.
bindEventHandler("OnResourceStop", thisResource, function (event, resource) {
	unbindKey(SDLK_F7);
	unbindKey(SDLK_F8);

	unbindKey(SDLK_TAB);

	// Don't leave the Mafia 1 HUD hidden after the resource is gone
	if (mafiaOneHUDItemMask != 0) {
		mafia.hud.setItemVisible(mafiaOneHUDItemMask, true);
	}
});

// ----------------------------------------------------------------------------

function toggleHUD() {
	hudEnabled = !hudEnabled;
	// Mafia 2 has no way to hide its HUD yet, only the chat
	if (typeof setHUDEnabled == "function") {
		setHUDEnabled(hudEnabled);
	}
	if (mafiaOneHUDItemMask != 0) {
		mafia.hud.setItemVisible(mafiaOneHUDItemMask, hudEnabled);
	}
	if (game.game == V_GAME_GTA_IV) {
		natives.displayCash(hudEnabled);
		natives.displayAmmo(hudEnabled);
		//natives.displayHud(hudEnabled);
		natives.displayRadar(hudEnabled);
		natives.displayAreaName(hudEnabled);
		natives.displayPlayerNames(hudEnabled);
		natives.setDisplayPlayerNameAndIcon(natives.getPlayerId(), false);
		triggerNetworkEvent("sb.msg", " has " + (hudEnabled ? "🚨SHOWN🚨" : "hidden") + " their HUD");
		triggerNetworkEvent("sb.hidename", natives.getPlayerId(), hudEnabled);
	}
}

addNetworkHandler(`sb.hidename`, function (id, enabled) {
	if (game.game != V_GAME_GTA_IV) {
		return false;
	}

	console.log("Hiding name for ID: " + id);
	natives.setDisplayPlayerNameAndIcon(id, enabled);
});

// ----------------------------------------------------------------------------

function toggleChatBox() {
	chatEnabled = !chatEnabled;
	setChatWindowEnabled(chatEnabled);
}

// ----------------------------------------------------------------------------

function hideChatBox() {
	// NOTE: This also turns the chat back on for players who hid it with F8, once TAB is let go.
	chatEnabled = true;
	setChatWindowEnabled(false);
}

// ----------------------------------------------------------------------------

function showChatBox() {
	chatHidden = false;
	setChatWindowEnabled(true);
}

// ----------------------------------------------------------------------------
