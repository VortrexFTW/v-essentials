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

// Configuration
let titleFont = null;
let subTitleFont = null;
let listFont = null;
let updateGTAIVInfo = null;
let updateGTAIVInfoInterval = 2500; // ms between checks for a changed episode or gamemode (GTA IV only). Only sent when it changed
let lastGTAIVEpisode = null;
let lastGTAIVGamemode = null;

let listWidth = game.width / 3;

// ----------------------------------------------------------------------------

bindEventHandler("OnResourceReady", thisResource, function (event, resource) {
	let fontStream = openFile("pricedown.ttf");
	if (fontStream != null) {
		titleFont = lucasFont.createFont(fontStream, 22.0);
		fontStream.close();
	}
	subTitleFont = lucasFont.createDefaultFont(12.0, "Roboto", "Light");
	listFont = lucasFont.createDefaultFont(12.0, "Roboto", "Light");

	// Only GTA IV shows the episode and gamemode on the scoreboard
	if (game.game == V_GAME_GTA_IV) {
		if (updateGTAIVInfo == null) {
			updateGTAIVInfo = setInterval(function () {
				// IMPORTANT: Only sends when something changed. Without this check, every player sends the same values to the server
				// every few seconds.
				if (!isConnected || (game.ivEpisode === lastGTAIVEpisode && game.ivGamemode === lastGTAIVGamemode)) {
					return;
				}

				lastGTAIVEpisode = game.ivEpisode;
				lastGTAIVGamemode = game.ivGamemode;
				triggerNetworkEvent("v.ivinfo.", lastGTAIVEpisode, lastGTAIVGamemode);
			}, updateGTAIVInfoInterval);
		}
	}
});

// ----------------------------------------------------------------------------

addEventHandler("OnDrawnHUD", function (event) {
	if ((isKeyDown(SDLK_TAB) && game.game < V_GAME_MAFIA_ONE) || (isKeyDown(SDLK_F5) && game.game >= V_GAME_MAFIA_ONE)) {
		// IMPORTANT: The fonts are only there once the resource is ready. Without this check, holding TAB before that fails on every
		// frame.
		if (listFont != null && titleFont != null) {
			let playersText = `PLAYERS`;
			let clients = getClients();
			let scoreboardStart = (game.height / 2) - (Math.floor(clients.length / 2) * 20);
			titleFont.render(playersText, [game.width / 2, scoreboardStart - 85], 0, 0.5, 0.0, titleFont.size, COLOUR_WHITE, false, false, false, true);

			let playerCountText = `${clients.length} connected`;
			subTitleFont.render(
				playerCountText,
				[game.width / 2, scoreboardStart - 55],
				0,
				0.5,
				0.0,
				subTitleFont.size,
				COLOUR_WHITE,
				false,
				false,
				false,
				true
			);

			let text = "";

			let listColumns = ["ID", "Name", "Ping"];
			if (typeof gta != "undefined") {
				// Episode
				text = "Unknown";
				if (game.game == GAME_GTA_IV) {
					listColumns = ["ID", "Name", "Ping", "Episode", "Gamemode"];
				}
			}

			let columnWidth = Math.round(listWidth / listColumns.length);
			let listLeft = Math.round(game.width / 2) - (listWidth / 2);

			graphics.drawRectangle(null, [listLeft, scoreboardStart - 5], [listWidth + 50, 1], COLOUR_WHITE);

			for (let i in listColumns) {
				let columnLeft = Math.round(listLeft + (columnWidth * i));
				listFont.render(
					listColumns[i],
					[columnLeft, scoreboardStart - 30],
					columnWidth,
					0.5,
					1.0,
					listFont.size,
					COLOUR_WHITE,
					false,
					false,
					false,
					true
				);
			}

			for (let i in clients) {
				let colour = COLOUR_WHITE;
				if (clients[i].getData("v.colour") != null) {
					colour = clients[i].getData("v.colour");
				}

				let name = clients[i].name;
				if (clients[i].getData("v.name") != null) {
					name = clients[i].getData("v.name");
				}

				let listColumnData = [String(clients[i].index), name, String(clients[i].getData("v.ping"))];
				if (typeof gta != "undefined") {
					// Episode
					text = "Unknown";
					if (game.game == V_GAME_GTA_IV) {
						listColumnData = [
							String(clients[i].index),
							name,
							String(clients[i].getData("v.ping")),
							// IMPORTANT: v.ivinfo is set by the server after the player's first "v.ivinfo." event. If a player hasn't sent
							// it yet, this fails and the rest of the list isn't drawn.
							ivEpisodes[clients[i].getData("v.ivinfo")[0]],
							ivGamemodes[clients[i].getData("v.ivinfo")[1]],
						];
					}
				}

				for (let j in listColumnData) {
					let columnLeft = Math.round(listLeft + (columnWidth * j));
					listFont.render(
						listColumnData[j],
						[columnLeft, scoreboardStart + (i * 20)],
						columnWidth,
						0.5,
						1.0,
						listFont.size,
						colour,
						false,
						false,
						false,
						true
					);
				}

				if (clients[i].getData("v.afk") == true) {
					listFont.render(
						"PAUSED",
						[listLeft + listWidth + 50, scoreboardStart + (i * 20)],
						columnWidth,
						0.5,
						1.0,
						listFont.size,
						colour,
						false,
						false,
						false,
						true
					);
				}
			}
		}
	}
});

// ----------------------------------------------------------------------------

// IMPORTANT: The order of this list and ivGamemodes matches the game's own numbers. Moving or removing a line shows the wrong names
// after it.
let ivEpisodes = [
	"IV",
	"TLAD",
	"TBoGT",
];

// ----------------------------------------------------------------------------

let ivGamemodes = [
	"Deathmatch",
	"Team Deathmatch",
	"Mafiya Work",
	"Team Mafiya Work",
	"Team Car Jack City",
	"Car Jack City",
	"Race",
	"GTA Race",
	"Party Mode",
	"Invalid (9)",
	"Cops n' Crooks",
	"Invalid (11)",
	"Turf War",
	"Deal Breaker",
	"Hangman's NOOSE",
	"Bomb da Base II",
	"Freemode",
	"Chopper v Chopper",
	"Witness Protection",
	"Club Business",
	"Races",
	"Team Deathmatch",
	"Own the City",
	"Lone Wolf Biker",
	"Deathmatch",
	"Instant Play",
	"Deathmatch",
	"Team Deathmatch",
	"Races",
	"GTA Races",
	"Custom (Sandbox)",
];

// ----------------------------------------------------------------------------
