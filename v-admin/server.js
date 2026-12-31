/**
 * @file server.js
 * @side server
 * @see symbols/v-admin-server.md for symbol and line-range map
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
let configFileName = "config.json"; // Local config file (gitignored, not committed). Missing values are filled in with defaults
let logMessagePrefix = `[${thisResource.name}]`;

let returnScriptsToClient = null;

// ----------------------------------------------------------------------------

bindEventHandler("onResourceStart", thisResource, (event, resource) => {
	loadConfig();
	// IMPORTANT: Clears the server's bans first, so only the ones in config.json are left. Without this, bans that were deleted from
	// the config stay active.
	server.unbanAllIPs();
	applyBansToServer();
	applyAdminPermissions();
	collectAllGarbage();
});

// ----------------------------------------------------------------------------

bindEventHandler("onResourceStop", thisResource, (event, resource) => {
	server.unbanAllIPs();
	// NOTE: Saving on stop overwrites config.json with what's in memory. Changes made to the file by hand while the resource is
	// running are lost, unless /reloadadmins or /reloadbans was used first.
	saveConfig();
	removeBansFromServer();
	collectAllGarbage();

	getClients().forEach((client) => {
		// IMPORTANT: Without this, players keep their admin level after this resource is stopped, and v-weather and others still
		// accept it.
		client.removeData("v.admin"); // Remove admin data from all players
	});
});

// ----------------------------------------------------------------------------

addEventHandler("onPlayerJoin", (event, client) => {
});

// ----------------------------------------------------------------------------

addEventHandler("onPlayerJoined", (event, client) => {
	if (typeof gta != "undefined") {
		sendClientBlockedScripts();
	}

	// IMPORTANT: Asks the player for their admin token. Without this, admins have no permissions after joining.
	triggerNetworkEvent("v.admin.token", client, scriptConfig.serverToken);
});

// ----------------------------------------------------------------------------

addCommandHandler("kick", (command, params, client) => {
	if (params == "") {
		messageClient(`Usage: /kick <name/id>`, client, COLOUR_YELLOW);
		return false;
	}

	let targetClient = getClientFromParams(params);

	if (targetClient == null) {
		messageAdmins(`${client.name} tried to kick ${params} but failed because no player is connected with that name.`);
		return false;
	}

	// IMPORTANT: SECURITY. Every command here needs its own level check like this one, followed by a return. Without it, any player
	// can use the command.
	if (client.getData("v.admin") < getLevelForCommand(command)) {
		messageAdmins(`${client.name} tried to kick ${targetClient.name} but failed because they aren't high enough level.`);
		return false;
	}

	if (targetClient.index == client.index) {
		messageAdmins(`${client.name} tried to kick ${targetClient.name} but failed because they tried to kick themselves.`);
		return false;
	}

	messageAdmins(`${targetClient.name} has been kicked!`);
	targetClient.disconnect();
});

// ----------------------------------------------------------------------------

addCommandHandler("scripts", (command, params, client) => {
	if (typeof gta == "undefined") {
		messageClient(`This command is only available on GTA Connected`, client, errorMessageColour);
		return false;
	}

	if (params == "") {
		messageClient(`Usage: /ban <name/id> <reason>`, client, COLOUR_YELLOW);
		return false;
	}

	let targetClient = getClientFromParams(params);

	if (targetClient == null) {
		messageAdmins(`${client.name} tried to running scripts for '${params}' but failed because no player is connected with that name/ID.`);
		return false;
	}

	if (client.getData("v.admin") < getLevelForCommand(command)) {
		messageAdmins(`${client.name} tried to get running scripts for ${targetClient.name} but failed because they aren't high enough level.`);
		return false;
	}

	returnScriptsToClient = client;
	requestGameScripts(targetClient, client);
});

// ----------------------------------------------------------------------------

addCommandHandler("ban", (command, params, client) => {
	if (params == "") {
		messageClient(`Usage: /ban <name/id> <reason>`, client, COLOUR_YELLOW);
		return false;
	}

	let splitParams = params.split(" ");
	let targetParams = splitParams[0];
	let reasonParams = splitParams.slice(1).join(" ");
	let targetClient = getClientFromParams(targetParams);

	if (targetClient == null) {
		messageAdmins(`${client.name} tried to ban '${params}' but failed because no player is connected with that name/ID.`);
		return false;
	}

	if (client.getData("v.admin") < getLevelForCommand(command)) {
		messageAdmins(`${client.name} tried to ban ${targetClient.name} but failed because they aren't high enough level.`);
		return false;
	}

	// IMPORTANT: The config keeps the ban for the next start, and server.banIP below applies it now. Without this, the ban is gone
	// after a restart.
	scriptConfig.bans.push({
		name: escapeJSONString(targetClient.name),
		ip: targetClient.ip,
		admin: escapeJSONString(client.name),
		reason: escapeJSONString(reasonParams),
		timeStamp: new Date().toLocaleDateString('en-GB'),
	});
	saveConfig();
	messageAdmins(`${targetClient.name}[${targetClient.index}] (IP: ${targetClient.ip}) has been banned by ${client.name}!`);
	server.banIP(targetClient.ip, 0);
	if (targetClient) {
		targetClient.disconnect();
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("unban", (command, params, client) => {
	if (params == "") {
		messageClient(`Usage: /unban <name/id>`, client, COLOUR_YELLOW);
		return false;
	}

	if (client.getData("v.admin") < getLevelForCommand(command)) {
		messageAdmins(`${client.name} tried to unban '${params}' but failed because they aren't high enough level.`);
		return false;
	}

	let removedBans = [];
	// Goes backwards because entries are taken out of the list. Going forwards would skip the one after each of them
	for (let i = scriptConfig.bans.length - 1; i >= 0; i--) {
		if (scriptConfig.bans[i].ip.indexOf(params) != -1 || scriptConfig.bans[i].name.toLowerCase().indexOf(params.toLowerCase()) != -1) {
			server.unbanIP(scriptConfig.bans[i].ip);
			let removedBan = scriptConfig.bans.splice(i, 1)[0];
			removedBans.push(removedBan);
		}
	}

	saveConfig();
	if (removedBans.length == 1) {
		messageAdmins(`${removedBans[0].name} (IP: ${removedBans[0].ip}) has been unbanned by ${client.name}!`);
	} else {
		messageAdmins(`${removedBans.length} bans matching '${params}' removed by ${client.name}!`);
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("a", (command, params, client) => {
	if (params == "") {
		messageClient(`Usage: /a <message>`, client, COLOUR_YELLOW);
		return false;
	}

	if (client.getData("v.admin") >= getLevelForCommand(command)) {
		messageAdmins(`${client.name}: ${params}`);
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("announce", (command, params, client) => {
	if (params == "") {
		messageClient(`Usage: /announce <message>`, client, COLOUR_YELLOW);
		return false;
	}

	// IMPORTANT: SECURITY. Without the "return false", players without permission could still send announcements.
	if (getPlayerAdminLevel(client) < getLevelForCommand(command)) {
		messageAdmins(`${client.name} tried to use announce but failed because they aren't high enough level.`);
		return false;
	}

	messageAnnounce(params);
});

// ----------------------------------------------------------------------------

addCommandHandler("blockscript", (command, params, client) => {
	if (typeof gta == "undefined") {
		messageClient(`This command is only available on GTA Connected`, client, errorMessageColour);
		return false;
	}

	if (params == "") {
		messageClient(`Usage: /blockscript <script name>`, client, COLOUR_YELLOW);
		return false;
	}

	if (client.getData("v.admin") < getLevelForCommand(command)) {
		messageAdmins(`${client.name} tried to block game script '${params}' but failed because they aren't high enough level.`);
		return false;
	}

	addBlockedScript(params);
});

// ----------------------------------------------------------------------------

addCommandHandler("makeadmin", (command, params, client) => {
	if (params == "") {
		messageClient(`Usage: /makeadmin <id/name> <level>`, client, COLOUR_YELLOW);
		return false;
	}

	let splitParams = params.split(" ");

	if (splitParams.length < 2) {
		messageClient(`Usage: /makeadmin <name/id> <level>`, client, COLOUR_YELLOW);
		messageClient(`Use level 0 to remove admin. Command levels can be customized in config.json.`, client, COLOUR_AQUA);
		return false;
	}

	let targetClient = getClientFromParams(splitParams.slice(0, -1).join(" "));
	let level = parseInt(splitParams.slice(-1)[0]);

	if (targetClient == null) {
		messageAdmins(`${client.name} tried to change admin status for '${params}' but failed because no player is connected with that name/ID.`);
		return false;
	}

	if (client.getData("v.admin") <= getLevelForCommand(command)) {
		messageAdmins(`${client.name} tried to change admin status for ${targetClient.name} but failed because they don't have the required level (${scriptConfig.commandLevels[command.toLowerCase()]}).`);
		return false;
	}

	// IMPORTANT: SECURITY. An admin can't give out a higher level than their own. Without this, a low level admin can make themselves
	// (or a friend) a top level one.
	if (level > getPlayerAdminLevel(client) && client.console == false) {
		messageAdmins(`${client.name} tried to change admin status for ${targetClient.name} but failed because they tried to set a higher level (${level}) than their own (${getPlayerAdminLevel(client)}).`);
		return false;
	}

	if (level > 0) {
		if (isAdminName(targetClient.name)) {
			let token = getTokenFromName(targetClient.name);
			targetClient.setData("v.admin", level, true);
			let index = scriptConfig.admins.findIndex(admin => admin.token == token);
			scriptConfig.admins[index].level = level;
			scriptConfig.admins[index].addedBy = escapeJSONString(client.name);
			scriptConfig.admins[index].ip = targetClient.ip; // Update the IP address in the config

			if (level >= scriptConfig.levelToUseBuiltInCommands) {
				targetClient.administrator = true;
			}

			messageAdmins(`${client.name} changed ${targetClient.name}'s admin level to ${level}!`);
			triggerNetworkEvent("v.admin.token.save", targetClient, token, scriptConfig.serverToken);
		} else {
			targetClient.setData("v.admin", level, true);
			messageAdmins(`${client.name} made ${targetClient.name} a level ${level} admin!`);
			// IMPORTANT: SECURITY. This is the admin's password, sent to their computer and saved there. A short or predictable one
			// could be guessed. Anyone who can read config.json can copy the tokens in it.
			let token = generateRandomString(128);
			scriptConfig.admins.push({
				ip: targetClient.ip,
				name: escapeJSONString(targetClient.name),
				level: level,
				token: token,
				addedBy: escapeJSONString(client.name),
			});
			triggerNetworkEvent("v.admin.token.save", targetClient, token, scriptConfig.serverToken);
		}
	} else {
		let token = getTokenFromName(targetClient.name);
		if (token != null) {
			// IMPORTANT: Removes the saved admin. Without this, they get their level back the next time they join.
			scriptConfig.admins = scriptConfig.admins.filter(admin => admin.token != token);
		}
		targetClient.removeData("v.admin");
		messageAdmins(`${client.name} removed ${targetClient.name} from admin!`);
	}

	saveConfig();
});

// ----------------------------------------------------------------------------

addCommandHandler("trainers", (command, params, client) => {
	if (server.game != V_GAME_GTA_IV) {
		messageClient(`This command is only available on GTA IV`, client, errorMessageColour);
		return false;
	}

	if (params == "") {
		messageClient(`Usage: /trainers <id/name>`, client, COLOUR_YELLOW);
		return false;
	}

	let targetClient = getClientFromParams(params);

	if (targetClient == null) {
		messageAdmins(`${client.name} tried to change trainer state for '${params}' but failed because no player is connected with that name/ID.`);
		return false;
	}

	if (client.getData("v.admin") <= getLevelForCommand(command)) {
		messageAdmins(`${client.name} tried to change trainer state for ${targetClient.name} but failed because they don't have the required level (${scriptConfig.commandLevels[command.toLowerCase()]}).`);
		return false;
	}

	targetClient.trainers = !targetClient.trainers;
	messageAdmins(`${client.name} ${(targetClient.trainers) ? "enabled" : "disabled"} trainers for ${targetClient.name}`);

	if (targetClient.trainers == true) {
		let token = generateRandomString(128);
		if (isPlayerAdmin(targetClient)) {
			token = getTokenFromName(targetClient.name);
		}

		scriptConfig.trainers.push({ ip: targetClient.ip, name: escapeJSONString(targetClient.name), token: token, addedBy: escapeJSONString(client.name) });
		triggerNetworkEvent("v.admin.token.save", targetClient, token, scriptConfig.serverToken);
	} else {
		scriptConfig.trainers = scriptConfig.trainers.filter(trainers => trainers.ip != targetClient.ip);
	}

	saveConfig();
});

// ----------------------------------------------------------------------------

addCommandHandler("ip", (command, params, client) => {
	if (params == "") {
		messageClient(`Usage: /ip <id/name>`, client, COLOUR_YELLOW);
		return false;
	}

	if (client.getData("v.admin") < getLevelForCommand(command)) {
		messageAdmins(`${client.name} tried to get IP address for '${params}' but failed because they aren't high enough admin.`);
		return false;
	}

	let targetClient = getClientFromParams(params);

	if (targetClient == null) {
		messageAdmins(`${client.name} tried to get IP address for '${params}' but failed because no player is connected with that name/ID.`);
		return false;
	}

	messageAdmin(`${targetClient.name}'s IP is ${targetClient.ip}`, client, COLOUR_YELLOW);
});

// ----------------------------------------------------------------------------

addCommandHandler("geoip", (command, params, client) => {
	if (params == "") {
		messageClient(`Usage: /ip <id/name>`, client, COLOUR_YELLOW);
		return false;
	}

	if (client.getData("v.admin") < getLevelForCommand(command)) {
		messageAdmins(`${client.name} tried to get GeoIP (location) information for '${params}' but failed because they aren't high enough admin.`);
		return false;
	}

	let targetClient = getClientFromParams(params);

	if (targetClient == null) {
		messageAdmins(`${client.name} tried to get GeoIP (location) information for '${params}' but failed because no player is connected with that name/ID.`);
		return false;
	}

	if (targetClient.ip.slice(0, 7) == "127.0.0" || targetClient.ip.slice(0, 7) == "192.168") {
		messageAdmins(`${client.name} tried to get GeoIP (location) information for ${targetClient.name} but failed because the IP address is a localhost or LAN IP`);
		return false;
	}

	let countryName = "Unknown";
	let subDivisionName = "Unknown";
	let cityName = "Unknown";

	try {
		countryName = module.geoip.getCountryName(scriptConfig.geoip.countryFile, targetClient);
		subDivisionName = module.geoip.getSubdivisionName(scriptConfig.geoip.subDivisionFile, targetClient);
		cityName = module.geoip.getCityName(scriptConfig.geoip.cityFile, targetClient);

		messageAdmin(`${targetClient.name}'s location is ${cityName}, ${subDivisionName}, ${countryName}`, client, COLOUR_YELLOW);
	} catch (err) {
		messageAdmin(`There was an error getting the geoip information for ${targetClient.name}`, client, errorMessageColour);
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("reloadadmins", (command, params, client) => {
	if (getPlayerAdminLevel(client) >= getLevelForCommand(command)) {
		loadConfig();
		applyAdminPermissions();
	}
});

// ----------------------------------------------------------------------------

addCommandHandler("reloadbans", (command, params, client) => {
	if (getPlayerAdminLevel(client) >= getLevelForCommand(command)) {
		loadConfig();
		removeBansFromServer();
		applyBansToServer();
	}
});

// ----------------------------------------------------------------------------

function messageAdmins(messageText) {
	getClients().forEach((client) => {
		if (getPlayerAdminLevel(client) > 0) {
			messageClient(`[ADMIN] [#FFFFFF]${messageText}`, client, COLOUR_ORANGE);
		}
	});

	console.warn(`[ADMIN] [#FFFFFF]${messageText}`);
}

// ----------------------------------------------------------------------------

function messageAnnounce(messageText) {
	triggerNetworkEvent("smallGameMessage", null, messageText, COLOUR_ORANGE, 5000);
}

// ----------------------------------------------------------------------------

function messageAdmin(messageText, client, colour) {
	if (client.console) {
		console.warn(`[ADMIN] ${messageText}`);
	} else {
		messageClient(`[ADMIN] [#FFFFFF]${messageText}`, client, colour);
		triggerNetworkEvent("receiveConsoleMessage", client, `[ADMIN] ${messageText}`);
	}
}

// ----------------------------------------------------------------------------

function getClientFromParams(params) {
	params = String(params).trim();
	if (params == "") {
		return null;
	}

	let clients = getClients();

	// Exact ID first, so "1" doesn't partial-match a name containing "1"
	// IMPORTANT: Without this, /ban 1 could hit a player with a 1 in their name instead of the player with ID 1.
	if (/^\d+$/.test(params)) {
		let byId = clients.find((client) => client.index == Number(params));
		if (byId) {
			return byId;
		}
	}

	let lowerParams = params.toLowerCase();
	return clients.find((client) => client.name.toLowerCase() == lowerParams)
		|| clients.find((client) => client.ip == params)
		|| clients.find((client) => client.name.toLowerCase().indexOf(lowerParams) != -1)
		|| null;
}

// ----------------------------------------------------------------------------

function saveConfig() {
	let configText = JSON.stringify(scriptConfig, null, '\t');
	if (!configText) {
		logInfo(`Config file could not be stringified`);
		return false;
	}

	logInfo(`Config file stringified successfully`);
	saveTextFile(configFileName, configText);
	logInfo(`Config file saved successfully`);
}

// ----------------------------------------------------------------------------

function logInfo(messageText) {
	console.log(logMessagePrefix.trim() + " " + messageText);
}

// ----------------------------------------------------------------------------

function logWarn(messageText) {
	console.warn(logMessagePrefix.trim() + " " + messageText);
}

// ----------------------------------------------------------------------------

function logError(messageText) {
	console.error(logMessagePrefix.trim() + " " + messageText);
}

// ----------------------------------------------------------------------------

let errorMessageColour = toColour(237, 67, 55, 255);

// ----------------------------------------------------------------------------

function loadConfig() {
	let configFile = loadTextFile(configFileName);
	logInfo(`Config file: ${typeof configFile}`);
	if (configFile == "" || configFile == null) {
		logError("config.json not found. A new one will be created ...");
		scriptConfig = {};
		fixMissingConfigStuff(false);
	} else {
		logInfo("Loaded config file contents successfully.");
		scriptConfig = JSON.parse(configFile);
		if (scriptConfig == null) {
			logError("Could not parse existing config.json. A new one will be created ...");
			logWarn("The old config.json will be renamed to config.corrupted.json so you don't lose any data");
			// IMPORTANT: Keeps a copy of the broken config before a new one replaces it. Without this, one typo in config.json deletes
			// every admin and ban.
			saveTextFile("config.corrupted.json", configFile);
			scriptConfig = {};
			fixMissingConfigStuff(false);
		}

		fixMissingConfigStuff();
		logInfo("Parsed config file successfully.");
	}
}

// ----------------------------------------------------------------------------

function isAdminIP(ip) {
	return scriptConfig.admins.some((admin) => admin.ip === ip);
}

// ----------------------------------------------------------------------------

function isAdminName(name) {
	return scriptConfig.admins.some((admin) => admin.name.toLowerCase().trim() === name.toLowerCase().trim());
}

// ----------------------------------------------------------------------------

function isAdminToken(token) {
	return scriptConfig.admins.some((admin) => admin.token.toLowerCase().trim() === token.toLowerCase().trim());
}

// ----------------------------------------------------------------------------

// IMPORTANT: The server's own ban list is empty after a restart, so the saved bans are added to it here. Without this, everyone who
// was banned can join again.
function applyBansToServer() {
	removeBansFromServer();
	scriptConfig.bans.forEach((ban) => {
		server.banIP(ban.ip, 0);
	});
}

// ----------------------------------------------------------------------------

function removeBansFromServer() {
	scriptConfig.bans.forEach((ban) => {
		server.unbanIP(ban.ip);
	});
}

// ----------------------------------------------------------------------------

function escapeJSONString(str) {
	return str.replace(/\\n/g, "\\n")
		.replace(/\\'/g, "\\'")
		.replace(/\\"/g, '\\"')
		.replace(/\\&/g, "\\&")
		.replace(/\\r/g, "\\r")
		.replace(/\\t/g, "\\t")
		.replace(/\\b/g, "\\b")
		.replace(/\\f/g, "\\f");
}

// ----------------------------------------------------------------------------

function applyAdminPermissions() {
	getClients().forEach((client) => {
		// IMPORTANT: Everyone goes back to 0 and has to send their token again (see the end of this function). Without this,
		// /reloadadmins doesn't take away permissions from removed admins.
		client.setData("v.admin", 0, true); // Reset admin level

		if (typeof client.trainers != "undefined") {
			client.trainers = areTrainersEnabledForEverybody();
		}
	});

	triggerNetworkEvent("v.admin.token", null, scriptConfig.serverToken);
}

// ----------------------------------------------------------------------------

function requestGameScripts(targetClient) {
	triggerNetworkEvent("requestGameScripts", targetClient);
}

// ----------------------------------------------------------------------------

addNetworkHandler("receiveGameScripts", function (fromClient, gameScripts) {
	if (!returnScriptsToClient) {
		return false;
	}

	if (returnScriptsToClient.console) {
		console.log(`${fromClient.name}'s game scripts: ${gameScripts.join(", ")}`);
	} else {
		messageClient(`${fromClient.name}'s game scripts: [#FFFF00]${gameScripts.join("[#CCCC00], [#FFFF00]")}`, returnScriptsToClient, COLOUR_AQUA);
	}
});

// ----------------------------------------------------------------------------

function addBlockedScript(scriptName) {
	scriptConfig.blockedScripts[server.game].push(scriptName);
	sendClientBlockedScripts(null);
}

// ----------------------------------------------------------------------------

function sendClientBlockedScripts(client) {
	triggerNetworkEvent("receiveBlockedScripts", client, scriptConfig.blockedScripts[server.game]);
}

// ----------------------------------------------------------------------------

function fixMissingConfigStuff(checkOldConfig = true) {
	let oldConfig = "";

	if (checkOldConfig) {
		oldConfig = JSON.stringify(scriptConfig, null, '\t');
	}

	if (typeof scriptConfig.serverToken == "undefined") {
		// IMPORTANT: Clients save their admin token under this value. If it changes, no admin token is found any more and every admin
		// has to be added again.
		scriptConfig.serverToken = generateRandomString(32);
	}

	if (typeof scriptConfig.commandLevels == "undefined") {
		// Default level for user is 0.
		// The default values below are based on 1 being a basic admin level, and 2 being an super admin level.
		scriptConfig.commandLevels = {
			"kick": 1,
			"scripts": 1,
			"ban": 1,
			"unban": 1,
			"a": 1,
			"announce": 1,
			"blockscript": 1,
			"makeadmin": 2, // Make this one higher than the rest
			"trainers": 1,
			"ip": 1,
			"geoip": 1,
			"reloadadmins": 1,
			"reloadbans": 1
		};
	}

	if (typeof scriptConfig.geoip == "undefined") {
		scriptConfig.geoip = {
			countryFile: "geoip/GeoLite2-Country.mmdb",
			subDivisionFile: "geoip/GeoLite2-City.mmdb",
			cityFile: "geoip/GeoLite2-City.mmdb"
		};
	}

	if (typeof scriptConfig.blockedScripts == "undefined") {
		scriptConfig.blockedScripts = new Array(10);
		scriptConfig.blockedScripts.fill([], 0, 10);
	}

	if (typeof scriptConfig.admins == "undefined") {
		scriptConfig.admins = [];
	}

	if (typeof scriptConfig.bans == "undefined") {
		scriptConfig.bans = [];
	}

	if (typeof scriptConfig.trainers == "undefined") {
		scriptConfig.trainers = [];
	}

	// IMPORTANT: Admins without a token are removed. Without this, isAdminToken fails on them, and a player who sends no token could
	// match one.
	for (let i = scriptConfig.admins.length - 1; i >= 0; i--) {
		if (typeof scriptConfig.admins[i].token == "undefined") {
			logWarn(`Removed admin '${scriptConfig.admins[i].name}' at index ${Number(i) + 1} because it was missing a token.`);
			scriptConfig.admins.splice(i, 1);
			continue;
		}

		if (typeof scriptConfig.admins[i].level == "undefined") {
			logWarn(`Setting admin '${scriptConfig.admins[i].name}' level to 1 because it was missing a level.`);
			scriptConfig.admins[i].level = 1;
		}
	}

	if (typeof scriptConfig.levelToUseBuiltInCommands == "undefined") {
		// Set default to the highest in existing command levels
		scriptConfig.levelToUseBuiltInCommands = Math.max(...Object.values(scriptConfig.commandLevels));
	}

	let newConfig = JSON.stringify(scriptConfig, null, '\t');
	if ((oldConfig != newConfig) || !checkOldConfig) {
		console.log("[V.ADMIN] Fixed missing config stuff");
		saveConfig();
	}
}

// ----------------------------------------------------------------------------

function generateRandomString(length, characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789") {
	var result = '';
	var charactersLength = characters.length;
	for (var i = 0; i < length; i++) {
		result += characters.charAt(Math.floor(Math.random() * charactersLength));
	}
	return result;
}

// ----------------------------------------------------------------------------

function getTokenFromName(name) {
	const matchedAdmin = scriptConfig.admins.find((admin) => admin.name === name);
	return matchedAdmin ? matchedAdmin.token : null;
}

// ----------------------------------------------------------------------------

function getTokenFromIP(ip) {
	return scriptConfig.admins.find((admin) => admin.ip == ip) ? admin.token : false;
}

// ----------------------------------------------------------------------------

addNetworkHandler("v.admin.token", function (fromClient, token) {
	let tokenValid = false;

	if (typeof fromClient.trainers != "undefined") {
		const matchedTrainers = scriptConfig.trainers.find((t) => t.token === token);
		fromClient.trainers = matchedTrainers ? true : areTrainersEnabledForEverybody();
	}

	// IMPORTANT: SECURITY. Local connections get full admin without a token. If players connect through a proxy or tunnel on this
	// computer, they all look local and all become admin. Remove this block in that case.
	if (isLanIP(fromClient.ip)) {
		messageAdmins(`${fromClient.name} is connecting from localhost and has full admin permissions!`);
		fromClient.setData("v.admin", 9999999, true);
		fromClient.administrator = true;
		return true;
	}

	const matchedAdmin = scriptConfig.admins.find((admin) => admin.token === token);

	// IMPORTANT: SECURITY. Kicks players who use an admin's name without having their token. Without this, anyone can pretend to be
	// an admin in chat.
	if (isAdminName(fromClient.name)) {
		if (getTokenFromName(fromClient.name) !== token) {
			messageAdmins(`${fromClient.name} was kicked from the server because they have an admin's name but invalid token.`);
			messageAdmins(`Either it's somebody trying to impersonate an admin, or it's a legit admin using a new/different computer.`);
			fromClient.disconnect();
			return false;
		}
	}

	// IMPORTANT: SECURITY. This is the only place where players get an admin level when joining. It has to depend on the token only,
	// since a name can be copied.
	if (matchedAdmin) {
		fromClient.setData("v.admin", matchedAdmin.level, true);
		if (matchedAdmin.level >= scriptConfig.levelToUseBuiltInCommands) {
			fromClient.administrator = true;
		}

		tokenValid = true;
	} else {
		fromClient.setData("v.admin", 0, true);
	}

	if (tokenValid) {
		messageAdmins(`${fromClient.name} passed the token check and was given admin permissions!`);

		if (matchedAdmin.ip != fromClient.ip) {
			logWarn(`Admin ${fromClient.name} has a different IP address (${fromClient.ip}) than the one in config.json (${matchedAdmin.ip}). Updating config ...`);
			matchedAdmin.ip = fromClient.ip; // Update the IP address in the config
			saveConfig();
		}
	}
});

// ----------------------------------------------------------------------------

function areTrainersEnabledForEverybody() {
	if (server.getCVar("trainers") == null) {
		return false;
	} else {
		return !!Number(server.getCVar("trainers")) == true;
	}
}

// ----------------------------------------------------------------------------

function getLevelForCommand(command) {
	if (typeof scriptConfig.commandLevels[command.toLowerCase()] == "undefined") {
		logWarn(`Command level for '${command}' is not defined in config.json`);
		// IMPORTANT: SECURITY. Every player has at least level 0. Without this, a command that's missing from commandLevels in
		// config.json could be used by everyone.
		return scriptConfig.levelToUseBuiltInCommands;
	}

	return scriptConfig.commandLevels[command.toLowerCase()];
}

// ----------------------------------------------------------------------------

function getPlayerAdminLevel(client) {
	// IMPORTANT: The server console has no v.admin value, so it's given the highest level here. Without this, it can't run the
	// commands that use this function.
	if (client.console == true) {
		return 99999999;
	}

	if (client.getData("v.admin") == null) {
		return 0;
	}

	return client.getData("v.admin");
}

// ----------------------------------------------------------------------------

function isLanIP(ip) {
	// IMPORTANT: SECURITY. Everybody this returns true for gets full admin. 127 and 10 are always private, but of 192 only 192.168 is.
	// Other 192 addresses belong to normal internet users.
	let ipSplit = ip.split(".");
	return ipSplit[0] == "127" || ipSplit[0] == "10" || (ipSplit[0] == "192" && ipSplit[1] == "168");
}

// ----------------------------------------------------------------------------
