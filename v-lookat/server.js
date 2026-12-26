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
	if (server.game != V_GAME_GTA_SA && server.game != V_GAME_MAFIA_ONE && server.game != V_GAME_MAFIA_TWO) {
		console.warn("The v-lookat resource only works on GTA San Andreas, Mafia 1 and Mafia 2. Stopping resource ...");
		thisResource.stop();
	}
});

// ----------------------------------------------------------------------------

// IMPORTANT: Passes the look on to every client. Without this, players only see their own head move. SECURITY: the
// ped comes from the client. Without the check, a modified client could turn other players' heads.
addNetworkHandler("v.p.lookat", function(client, ped, position) {
	if (ped == null || ped != client.player) {
		return;
	}

	triggerNetworkEvent("v.p.lookat", null, ped, position);
});

// ----------------------------------------------------------------------------
