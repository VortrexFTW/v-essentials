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

addNetworkHandler("v.colour", () => {
	// IMPORTANT: Only GTA IV has setNametag. The other games read v.colour in v-nametags instead. Without this check, this fails on
	// them.
	if (game.game != V_GAME_GTA_IV) {
		return false;
	}

	getClients().forEach((client) => {
		client.player.setNametag(client.name, Number(client.getData("v.colour")) || COLOUR_WHITE);
	});
});

// ----------------------------------------------------------------------------
