/**
 * @file server.js
 * @side server
 * @classes WeatherData
 * @see symbols/v-weather-server.md for symbol and line-range map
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

let scriptConfig = null;
let configFileName = "config.json"; // Local config file (gitignored, not committed). Missing values are filled in with the defaults below

// Defaults used to fill in anything missing from the config file
let defaultUseRealWorldWeather = false;
let defaultWeatherOnStartup = "Clear";
let defaultWeatherAPIKey = "";
let defaultWeatherLocation = "New York City";
let defaultExtraParams = "aqi=no";
let defaultUpdateInterval = 600000; // Milliseconds between real world weather updates
let defaultFallingSnowOnStartup = false;
let defaultGroundSnowOnStartup = false;
let defaultHeavySnowOnStartup = false;
let defaultSnowRainbowColours = false;
let defaultSnowBumpiness = 1.0;
let defaultMafiaWeatherParams = {};
let defaultMafiaSnowOnStartup = false;
let defaultCommandLevels = {
	"fallingsnow": 1,
	"groundsnow": 1,
	"forcesnow": 1,
	"heavysnow": 1,
	"confettisnow": 1,
	"snowbumpiness": 1,
	"weatherparam": 1,
	"weatherparams": 1,
	"rain": 1,
	"snow": 1
};

// ===========================================================================

class WeatherData {
	constructor(weatherId, name, data) {
		this.weatherId = weatherId;
		this.name = name;

		this.weatherAPICodes = (typeof data.weatherAPICodes != "undefined") ? data.weatherAPICodes : [];
	}
}

// ===========================================================================

let weather = {
	[V_GAME_GTA_III]: [ // GTA III
		new WeatherData(0, "Clear", { weatherAPICodes: [1000, 1003] }),
		new WeatherData(1, "Overcast", { weatherAPICodes: [1006, 1009] }),
		new WeatherData(2, "Thunderstorm", { weatherAPICodes: [1087] }),
		new WeatherData(3, "Fog", { weatherAPICodes: [1135, 1147] }),
		new WeatherData(4, "Sunny", { weatherAPICodes: [1000, 1003] }),
		new WeatherData(5, "Rainy", { weatherAPICodes: [1150, 1153, 1168, 1171, 1180, 1183, 1186, 1189, 1192, 1195, 1198, 1201, 1243, 1246] }),
	],
	[V_GAME_GTA_VC]: [ // GTA Vice City
		new WeatherData(0, "Clear", { weatherAPICodes: [1000, 1003] }),
		new WeatherData(1, "Overcast", { weatherAPICodes: [1006, 1009] }),
		new WeatherData(2, "Thunderstorm", { weatherAPICodes: [1087, 1150, 1153, 1168, 1171, 1180, 1183, 1186, 1189, 1192, 1195, 1198, 1201, 1243, 1246] }),
		new WeatherData(3, "Fog", { weatherAPICodes: [1135, 1147] }),
		new WeatherData(4, "Sunny", { weatherAPICodes: [1000, 1003] }),
	],
	[V_GAME_GTA_SA]: [ // GTA San Andreas
		new WeatherData(0, "Blue Skies", { weatherAPICodes: [1000, 1003] }),
		new WeatherData(8, "Thunderstorm", { weatherAPICodes: [1087] }),
		new WeatherData(9, "Cloudy/Foggy", { weatherAPICodes: [1135, 1147] }),
		new WeatherData(10, "Clear Blue Skies", { weatherAPICodes: [1000, 1003] }),
		new WeatherData(16, "Dull/Rainy", { weatherAPICodes: [1150, 1153, 1168, 1171, 1180, 1183, 1186, 1189, 1192, 1195, 1198, 1201, 1243, 1246] }),
	],
	[V_GAME_GTA_IV]: [ // GTA IV
		new WeatherData(0, "Extra Sunny", { weatherAPICodes: [1000, 1003] }),
		new WeatherData(3, "Cloudy", { weatherAPICodes: [1006, 1009] }),
		new WeatherData(4, "Rain", { weatherAPICodes: [1150, 1153, 1168, 1171, 1180, 1183, 1186, 1189, 1192, 1195, 1198, 1201, 1243, 1246] }),
		new WeatherData(6, "Foggy", { weatherAPICodes: [1135, 1147] }),
		new WeatherData(7, "Thunderstorm", { weatherAPICodes: [1087] })
	],
	[V_GAME_MAFIA_TWO]: [ // Mafia 2, the game's day templates (set on each client). Snow also needs the winter city.
		new WeatherData("DT_RTRclear_day_afternoon", "Clear", { weatherAPICodes: [1000, 1003, 1006, 1009] }),
		new WeatherData("DT_RTRfoggy_day_afternoon", "Fog", { weatherAPICodes: [1030, 1135, 1147] }),
		new WeatherData("DT_RTRrainy_day_afternoon", "Rain", { weatherAPICodes: [1063, 1087, 1150, 1153, 1168, 1171, 1180, 1183, 1186, 1189, 1192, 1195, 1198, 1201, 1240, 1243, 1246, 1273, 1276] }),
		new WeatherData("DTFreeRideDaySnow", "Snow", { weatherAPICodes: [1066, 1069, 1072, 1114, 1117, 1204, 1207, 1210, 1213, 1216, 1219, 1222, 1225, 1237, 1249, 1252, 1255, 1258, 1261, 1264, 1279, 1282] }),
		new WeatherData("DTFreerideNight", "Night", {}),
	],
};

// The Mafia 2 day template the clients should have
let mafiaTwoWeather = null;

// ===========================================================================

// Mafia 1 rain/weather-system params for game.setWeatherParam (client-side only in MafiaC)
// type: "bool" (on/off), "int", "colour" (packed 32-bit, stored verbatim by the game) or "float"
let mafiaWeatherParamTypes = [
	{ id: 0, name: "on", type: "bool" },			// WEATHER_ON
	{ id: 3, name: "colourlow", type: "colour" },	// WEATHER_COLOR_L
	{ id: 4, name: "colourhigh", type: "colour" },	// WEATHER_COLOR_H
	{ id: 5, name: "speed", type: "float" },		// WEATHER_SPEED
	{ id: 6, name: "length", type: "float" },		// WEATHER_LEN
	{ id: 7, name: "width", type: "float" },		// WEATHER_WIDTH
	{ id: 8, name: "maxdist", type: "float" },		// WEATHER_MAX_DIST
	{ id: 9, name: "maxheight", type: "float" },	// WEATHER_MAX_HEIGHT
	{ id: 10, name: "maxcount", type: "int" },		// WEATHER_MAX_CNT
	{ id: 11, name: "dirx", type: "float" },		// WEATHER_DIR_X
	{ id: 12, name: "diry", type: "float" },		// WEATHER_DIR_Y
	{ id: 13, name: "dirz", type: "float" },		// WEATHER_DIR_Z
	{ id: 14, name: "mode", type: "int" },			// WEATHER_MODE
];

// Only params that have been set are synced, so untouched params keep the map's own values
let mafiaWeatherParams = {};

// Mafia 1 /snow: the rain system turned into snow (slow, short, wide, white particles).
// Same names and value formats as /weatherparam. config.json's "mafiaSnowParams" replaces these if it's set.
let mafiaSnowParams = {
	on: "on",
	colourlow: "#FFFFFFFF",
	colourhigh: "#FFFFFFFF",
	speed: "1.5",
	length: "0.06",
	width: "0.06",
	maxcount: "3000",
};

// The params /snow replaced, put back by /snow off (null while it isn't snowing)
let mafiaSnowPreviousParams = null;

// ===========================================================================

let fallingSnow = false;
let groundSnow = false;
let forceSnow = false;
let heavySnow = false;
let snowConfetti = false;
let snowBumpiness = 1.0;

// ===========================================================================

bindEventHandler("OnResourceStart", thisResource, function (event, resource) {
	// Load the config. A missing file is created with the defaults.
	let configFile = loadTextFile(configFileName);
	let isNewConfig = (configFile == null || configFile == "");
	if (isNewConfig) {
		console.log(`[${thisResource.name}] ${configFileName} not found. A new one will be created ...`);
		scriptConfig = {};
	} else {
		scriptConfig = JSON.parse(configFile);
		if (scriptConfig == null) {
			console.error(`[${thisResource.name}] Could not parse ${configFileName}. Resource stopping ...`);
			event.preventDefault();
			// IMPORTANT: Stops here when config.json has a mistake in it. Without this, the code below fails on the missing config. The
			// file isn't overwritten, so it can still be fixed.
			return false;
		}
	}

	// Fill in any missing config values with defaults, and save the config file if anything changed
	let oldConfig = JSON.stringify(scriptConfig, null, '\t');

	if (typeof scriptConfig.useRealWorldWeather == "undefined") {
		scriptConfig.useRealWorldWeather = defaultUseRealWorldWeather;
	}

	if (typeof scriptConfig.weatherOnStartup == "undefined") {
		scriptConfig.weatherOnStartup = defaultWeatherOnStartup;
	}

	if (typeof scriptConfig.weatherAPIKey == "undefined") {
		scriptConfig.weatherAPIKey = defaultWeatherAPIKey;
	}

	if (typeof scriptConfig.weatherLocation == "undefined") {
		scriptConfig.weatherLocation = defaultWeatherLocation;
	}

	if (typeof scriptConfig.extraParams == "undefined") {
		scriptConfig.extraParams = defaultExtraParams;
	}

	if (typeof scriptConfig.updateInterval == "undefined") {
		scriptConfig.updateInterval = defaultUpdateInterval;
	}

	if (typeof scriptConfig.fallingSnowOnStartup == "undefined") {
		scriptConfig.fallingSnowOnStartup = defaultFallingSnowOnStartup;
	}

	if (typeof scriptConfig.groundSnowOnStartup == "undefined") {
		scriptConfig.groundSnowOnStartup = defaultGroundSnowOnStartup;
	}

	if (typeof scriptConfig.heavySnowOnStartup == "undefined") {
		scriptConfig.heavySnowOnStartup = defaultHeavySnowOnStartup;
	}

	if (typeof scriptConfig.snowRainbowColours == "undefined") {
		scriptConfig.snowRainbowColours = defaultSnowRainbowColours;
	}

	if (typeof scriptConfig.snowBumpiness == "undefined") {
		scriptConfig.snowBumpiness = defaultSnowBumpiness;
	}

	if (typeof scriptConfig.mafiaWeatherParams == "undefined") {
		scriptConfig.mafiaWeatherParams = Object.assign({}, defaultMafiaWeatherParams);
	}

	if (typeof scriptConfig.mafiaSnowOnStartup == "undefined") {
		scriptConfig.mafiaSnowOnStartup = defaultMafiaSnowOnStartup;
	}

	if (typeof scriptConfig.commandLevels == "undefined") {
		scriptConfig.commandLevels = Object.assign({}, defaultCommandLevels);
	}

	let newConfig = JSON.stringify(scriptConfig, null, '\t');
	if (oldConfig != newConfig || isNewConfig) {
		console.log(`[${thisResource.name}] Fixed missing config stuff`);
		saveTextFile(configFileName, newConfig);
	}

	if (server.game == V_GAME_MAFIA_ONE) {
		let configParams = scriptConfig.mafiaWeatherParams || {};
		for (let name in configParams) {
			let paramType = getMafiaWeatherParamType(name);
			let value = (paramType != null) ? parseMafiaWeatherParamValue(paramType, String(configParams[name])) : null;
			if (value == null) {
				console.warn(`[${thisResource.name}] Invalid Mafia weather param in config.json: ${name} = ${configParams[name]}`);
				continue;
			}
			mafiaWeatherParams[paramType.id] = value;
		}

		if (typeof scriptConfig.mafiaSnowParams == "object" && scriptConfig.mafiaSnowParams != null) {
			mafiaSnowParams = scriptConfig.mafiaSnowParams;
		}

		if (scriptConfig.mafiaSnowOnStartup === true) {
			setMafiaSnow(true);
		}

		updateClientMafiaWeather(null);
		// IMPORTANT: Mafia 1 has no server weather, so it stops here. Without this, updateWeather below fails, since there's no
		// weather list for it.
		return;
	}

	fallingSnow = scriptConfig.fallingSnowOnStartup === true;
	groundSnow = scriptConfig.groundSnowOnStartup === true;
	heavySnow = scriptConfig.heavySnowOnStartup === true;
	snowConfetti = scriptConfig.snowRainbowColours === true;
	snowBumpiness = Number(scriptConfig.snowBumpiness) || 1.0;

	updateWeather();

	if (scriptConfig.useRealWorldWeather) {
		console.log(`[${thisResource.name}] Resource started. Current weather location: ${scriptConfig.weatherLocation}`);
		setInterval(() => {
			updateWeather();
		}, scriptConfig.updateInterval || 600000); // Default update interval is 10 minutes
	}
});

// ===========================================================================

function updateWeather() {
	// IMPORTANT: Without this check, the online weather service is used even when it's turned off in the config.
	if (scriptConfig.useRealWorldWeather !== true) {
		let gtaWeatherData = weather[server.game].find(w => w.name.toLowerCase().includes(scriptConfig.weatherOnStartup.toLowerCase()));
		if (typeof gtaWeatherData == "undefined") {
			console.warn(`[${thisResource.name}] No weather named ${scriptConfig.weatherOnStartup} on this game, using ${weather[server.game][0].name}`);
			gtaWeatherData = weather[server.game][0];
		}
		forceWeather(gtaWeatherData);
		return;
	}

	// No promise: the server never runs promise callbacks (.then), so the weather is handled right in httpGet's callback
	let url = `https://api.weatherapi.com/v1/current.json?key=${scriptConfig.weatherAPIKey}&q=${scriptConfig.weatherLocation}&=${scriptConfig.extraParams}`;
	httpGet(
		url,
		"",
		function (data) {
			data = String.fromCharCode.apply(null, new Uint8Array(data));
			data = JSON.parse(data);

			// IMPORTANT: The service sends an error instead of the weather when the API key or location is wrong. Without this check,
			// the code below fails on every update.
			if (typeof data.current == "undefined") {
				console.error(`[${thisResource.name}] Current weather data is undefined. Resource stopping ...`);
				thisResource.stop();
				return;
			}

			let gtaWeatherData = weather[server.game].find(w => w.weatherAPICodes.includes(data.current.condition.code));
			// IMPORTANT: Not every real weather type has a match in the game. Without this check, forceWeather fails for those.
			if (typeof gtaWeatherData == "undefined") {
				console.error(`[${thisResource.name}] No GTA weather data found for API code: ${data.current.condition.code}. Weather not updated (existing in-game weather will remain).`);
				return false;
			}

			console.log(`[${thisResource.name}] Updating in-game weather to: ${gtaWeatherData.name} (${gtaWeatherData.weatherId})`);
			forceWeather(gtaWeatherData);
		},
		function (data) {
		}
	);
}

// ===========================================================================

function forceWeather(weatherData) {
	if (server.game == V_GAME_MAFIA_TWO) {
		mafiaTwoWeather = weatherData;
		updateClientMafiaTwoWeather(null);
		return;
	}

	game.forceWeather(weatherData.weatherId);
}

// ===========================================================================

function updateClientMafiaTwoWeather(client) {
	if (server.game != V_GAME_MAFIA_TWO || mafiaTwoWeather == null) {
		return false;
	}

	triggerNetworkEvent("v.weather.m2", client, mafiaTwoWeather.weatherId, mafiaTwoWeather.name == "Snow");
}

// ===========================================================================

// IMPORTANT: Sends the current weather and snow to new players. Without this, they only see the next change, not what everyone else
// already has.
addEventHandler("OnPlayerJoined", (event, client) => {
	if (server.game == V_GAME_MAFIA_ONE) {
		updateClientMafiaWeather(client);
	} else if (server.game == V_GAME_MAFIA_TWO) {
		updateClientMafiaTwoWeather(client);
	} else {
		updateClientSnow(client);
	}
});

// ===========================================================================

addNetworkHandler("v.snow", (client) => {
	updateClientSnow(client);
});

// ===========================================================================

// Clients ask for the full param set after each map load, since a new mission scene starts with its own weather
addNetworkHandler("v.weather.params", (client) => {
	updateClientMafiaWeather(client);
});

// ===========================================================================

// Mafia 2 clients ask once the city is up, the weather can't be set before that
addNetworkHandler("v.weather.m2", (client) => {
	updateClientMafiaTwoWeather(client);
});

// ===========================================================================

addCommandHandler("fallingsnow", (command, params, client) => {
	if (!canUseSnowCommand(command, client)) {
		return false;
	}

	fallingSnow = !fallingSnow;
	updateClientSnow(null);
});

// ===========================================================================

addCommandHandler("groundsnow", (command, params, client) => {
	if (!canUseSnowCommand(command, client)) {
		return false;
	}

	groundSnow = !groundSnow;
	updateClientSnow(null);
});

// ===========================================================================

addCommandHandler("forcesnow", (command, params, client) => {
	if (!canUseSnowCommand(command, client)) {
		return false;
	}

	forceSnow = !forceSnow;
	updateClientSnow(null);
});

// ===========================================================================

addCommandHandler("heavysnow", (command, params, client) => {
	if (!canUseSnowCommand(command, client)) {
		return false;
	}

	heavySnow = !heavySnow;
	updateClientSnow(null);
});

// ===========================================================================

addCommandHandler("confettisnow", (command, params, client) => {
	if (!canUseSnowCommand(command, client)) {
		return false;
	}

	snowConfetti = !snowConfetti;
	updateClientSnow(null);
});

// ===========================================================================

addCommandHandler("snowbumpiness", (command, params, client) => {
	if (!canUseSnowCommand(command, client)) {
		return false;
	}

	if (isNaN(parseFloat(params))) {
		messageClient(`Usage: /${command} <amount>`, client, COLOUR_YELLOW);
		return false;
	}

	snowBumpiness = parseFloat(params);
	updateClientSnow(null);
});

// ===========================================================================

addCommandHandler("weatherparam", (command, params, client) => {
	if (!canUseMafiaWeatherCommand(command, client)) {
		return false;
	}

	let splitParams = (params || "").trim().split(/\s+/);
	let paramType = getMafiaWeatherParamType(splitParams[0] || "");
	if (splitParams.length < 2 || paramType == null) {
		messageClient(`Usage: /${command} <param> <value>`, client, COLOUR_YELLOW);
		messageClient(`Params: ${mafiaWeatherParamTypes.map(p => p.name).join(", ")}`, client, COLOUR_YELLOW);
		return false;
	}

	let value = parseMafiaWeatherParamValue(paramType, splitParams[1]);
	if (value == null) {
		messageClient(`Invalid value for ${paramType.name} (expected ${getMafiaWeatherParamTypeHint(paramType)})`, client, COLOUR_ORANGE);
		return false;
	}

	setMafiaWeatherParam(paramType.id, value);
	messageClient(`Weather param ${paramType.name} set to ${formatMafiaWeatherParamValue(paramType, value)}`, client, COLOUR_LIME);
});

// ===========================================================================

addCommandHandler("weatherparams", (command, params, client) => {
	if (!canUseMafiaWeatherCommand(command, client)) {
		return false;
	}

	let setParams = mafiaWeatherParamTypes.filter(p => typeof mafiaWeatherParams[p.id] != "undefined");
	if (setParams.length == 0) {
		messageClient(`No weather params are set (the map's own weather is being used)`, client, COLOUR_YELLOW);
		return true;
	}

	messageClient(
		`Weather params: ${setParams.map(p => `${p.name}=${formatMafiaWeatherParamValue(p, mafiaWeatherParams[p.id])}`).join(", ")}`,
		client,
		COLOUR_YELLOW
	);
});

// ===========================================================================

addCommandHandler("rain", (command, params, client) => {
	if (!canUseMafiaWeatherCommand(command, client)) {
		return false;
	}

	let enabled = (params && params.trim() != "") ? parseMafiaWeatherParamValue(getMafiaWeatherParamType("on"), params.trim()) : !mafiaWeatherParams[0];
	if (enabled == null) {
		messageClient(`Usage: /${command} [on/off]`, client, COLOUR_YELLOW);
		return false;
	}

	setMafiaWeatherParam(0, enabled);
	messageClient(`Rain ${(enabled) ? "enabled" : "disabled"}`, client, COLOUR_LIME);
});

// ===========================================================================

addCommandHandler("snow", (command, params, client) => {
	if (!canUseMafiaWeatherCommand(command, client)) {
		return false;
	}

	let enabled = (params && params.trim() != "")
		? parseMafiaWeatherParamValue(getMafiaWeatherParamType("on"), params.trim())
		: (mafiaSnowPreviousParams == null);
	if (enabled == null) {
		messageClient(`Usage: /${command} [on/off]`, client, COLOUR_YELLOW);
		return false;
	}

	if (!setMafiaSnow(enabled)) {
		messageClient(`Snow is already ${(enabled) ? "on" : "off"}`, client, COLOUR_YELLOW);
		return false;
	}

	messageClient(`Snow ${(enabled) ? "enabled" : "disabled"}`, client, COLOUR_LIME);
});

// ===========================================================================

function updateClientSnow(client) {
	if (server.game == V_GAME_MAFIA_ONE) {
		return false;
	}

	triggerNetworkEvent("v.snow", client, fallingSnow, groundSnow, forceSnow, heavySnow, snowConfetti, snowBumpiness);
}

// ===========================================================================

function updateClientMafiaWeather(client) {
	if (server.game != V_GAME_MAFIA_ONE) {
		return false;
	}

	triggerNetworkEvent("v.weather.params", client, JSON.stringify(mafiaWeatherParams));
}

// ===========================================================================

function setMafiaWeatherParam(paramId, value) {
	mafiaWeatherParams[paramId] = value;
	triggerNetworkEvent("v.weather.param", null, paramId, value);
}

// ===========================================================================

// Turns the rain system into snow, or puts back the params it replaced. False if it was already in that state.
function setMafiaSnow(enabled) {
	// IMPORTANT: Does nothing if snow is already in that state. Without this, using /snow on twice saves the snow values as the
	// "previous" ones, and /snow off can't undo them.
	if (enabled == (mafiaSnowPreviousParams != null)) {
		return false;
	}

	if (enabled) {
		mafiaSnowPreviousParams = {};
		let changedParams = {};
		for (let name in mafiaSnowParams) {
			let paramType = getMafiaWeatherParamType(name);
			let value = (paramType != null) ? parseMafiaWeatherParamValue(paramType, String(mafiaSnowParams[name])) : null;
			if (value == null) {
				console.warn(`[${thisResource.name}] Invalid Mafia snow param: ${name} = ${mafiaSnowParams[name]}`);
				continue;
			}

			mafiaSnowPreviousParams[paramType.id] = mafiaWeatherParams[paramType.id];
			mafiaWeatherParams[paramType.id] = value;
			changedParams[paramType.id] = value;
		}

		triggerNetworkEvent("v.weather.params", null, JSON.stringify(changedParams));
		return true;
	}

	// The game can't hand back the map's own values, so params that weren't set before snow keep the snow
	// value until the next map load. Rain is switched off so they aren't seen.
	let changedParams = {};
	for (let paramId in mafiaSnowPreviousParams) {
		let previousValue = mafiaSnowPreviousParams[paramId];
		if (typeof previousValue == "undefined") {
			delete mafiaWeatherParams[paramId];
		} else {
			mafiaWeatherParams[paramId] = previousValue;
			changedParams[paramId] = previousValue;
		}
	}

	if (typeof changedParams[0] == "undefined") {
		changedParams[0] = false;
		if (typeof mafiaWeatherParams[0] != "undefined") {
			mafiaWeatherParams[0] = false;
		}
	}

	mafiaSnowPreviousParams = null;
	triggerNetworkEvent("v.weather.params", null, JSON.stringify(changedParams));
	return true;
}

// ===========================================================================

function getMafiaWeatherParamType(nameOrId) {
	let lowerName = String(nameOrId).toLowerCase();
	return mafiaWeatherParamTypes.find(p => p.name == lowerName || String(p.id) == lowerName) || null;
}

// ===========================================================================

function parseMafiaWeatherParamValue(paramType, valueString) {
	let lowerValue = valueString.toLowerCase();
	switch (paramType.type) {
		case "bool":
			if (["on", "true", "yes", "1"].includes(lowerValue)) {
				return true;
			}
			if (["off", "false", "no", "0"].includes(lowerValue)) {
				return false;
			}
			return null;

		case "int": {
			let value = parseInt(lowerValue, 10);
			return (isNaN(value) || value < 0) ? null : value;
		}

		case "colour": {
			// Hex as AARRGGBB, or RRGGBB for full alpha (optionally prefixed with # or 0x)
			let hex = lowerValue.replace(/^(#|0x)/, "");
			if (!/^([0-9a-f]{6}|[0-9a-f]{8})$/.test(hex)) {
				return null;
			}
			return ((hex.length == 6) ? parseInt(`ff${hex}`, 16) : parseInt(hex, 16)) >>> 0;
		}

		case "float": {
			let value = parseFloat(lowerValue);
			return isNaN(value) ? null : value;
		}
	}

	return null;
}

// ===========================================================================

function formatMafiaWeatherParamValue(paramType, value) {
	switch (paramType.type) {
		case "bool":
			return (value) ? "on" : "off";

		case "colour":
			return `#${value.toString(16).toUpperCase().padStart(8, "0")}`;

		default:
			return String(value);
	}
}

// ===========================================================================

function getMafiaWeatherParamTypeHint(paramType) {
	switch (paramType.type) {
		case "bool":
			return "on/off";

		case "int":
			return "a whole number";

		case "colour":
			return "a hex colour like #AARRGGBB or #RRGGBB";

		default:
			return "a number";
	}
}

// ===========================================================================

function canUseSnowCommand(command, client) {
	if (server.game == V_GAME_MAFIA_ONE) {
		messageClient(`Snow is not available on Mafia: The City of Lost Heaven!`, client, COLOUR_ORANGE);
		return false;
	}

	return canUseCommand(command, client);
}

// ===========================================================================

function canUseMafiaWeatherCommand(command, client) {
	if (server.game != V_GAME_MAFIA_ONE) {
		messageClient(`The ${command} command is only available on Mafia: The City of Lost Heaven!`, client, COLOUR_ORANGE);
		return false;
	}

	return canUseCommand(command, client);
}

// ===========================================================================

function canUseCommand(command, client) {
	let level = scriptConfig.commandLevels[command.toLowerCase()];
	if (typeof level == "undefined") {
		level = 1;
	}

	// IMPORTANT: SECURITY. Checks the level v-admin gave the player. Without this, anyone can change the weather for the whole
	// server.
	if (getPlayerAdminLevel(client) < level) {
		messageClient(`You can't use the ${command} command!`, client, COLOUR_ORANGE);
		return false;
	}

	return true;
}

// ===========================================================================

function getPlayerAdminLevel(client) {
	if (client.console == true) {
		return 99999999;
	}

	return client.getData("v.admin") || 0;
}

// ===========================================================================
