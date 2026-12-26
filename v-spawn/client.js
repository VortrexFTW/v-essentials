"use strict";

// ----------------------------------------------------------------------------

// Mafia 1 spawn point used when the loaded map has no entry in mapSpawnPoints
let defaultMapSpawnPoint = "FREERIDE";

// Print the map name when it has no spawn point of its own
let logMissingSpawnPoints = true;

// ----------------------------------------------------------------------------

addEventHandler("OnMapLoaded", function (event, mapName) {
	// IMPORTANT: On a server, the server spawns the player. The rest is only for singleplayer. Without this check, the client also
	// makes its own player and there are two.
	if (isConnected) {
		triggerNetworkEvent("OnMapLoaded", mapName);
	} else if (game.game == V_GAME_MAFIA_TWO) {
		// Mafia 2 always loads its own freeride world, the game's own player is taken over
		let spawnPoint = (typeof mafiaTwoSpawnPoints[mapName] != "undefined") ? mafiaTwoSpawnPoints[mapName] : mafiaTwoSpawnPoints["freeride"];
		game.createPlayer(spawnPoint, 0.0, getRandomSkin(game.game));
	} else {
		let spawnPoint = mapSpawnPoints[String(mapName).toUpperCase()];
		if (typeof spawnPoint == "undefined") {
			if (logMissingSpawnPoints) {
				console.log(`[v-spawn] No spawn point for map "${mapName}", using ${defaultMapSpawnPoint}`);
			}
			spawnPoint = mapSpawnPoints[defaultMapSpawnPoint];
		}
		game.createPlayer(spawnPoint, 0.0, getRandomSkin(game.game));
	}
});

// ----------------------------------------------------------------------------
