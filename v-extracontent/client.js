/**
 * @file client.js
 * @side client
 * @classes CustomSound, CustomImage, CustomDefaultFont, CustomFont, RemovedWorldObject, CustomModel
 * @see symbols/v-extracontent-client.md for symbol and line-range map
 */

"use strict";

// ===========================================================================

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

// ===========================================================================

let resourceStarted = false;
let resourceReady = false;
let resourceInit = false;

let customWorldGraphicsReady = false;

let movingGates = [];

let otherContentResources = [];

// Mafia 1: custom game files that finished downloading, applied all at once when the resource is ready
let downloadedGameFiles = [];

// ===========================================================================

const STREAM_DISTANCE_EXTREME = 1000.0;
const STREAM_DISTANCE_HIGH = 500.0;
const STREAM_DISTANCE_MEDIUM = 250.0;
const STREAM_DISTANCE_LOW = 100.0;

const IMAGE_TYPE_NONE = 0;
const IMAGE_TYPE_PNG = 1;
const IMAGE_TYPE_BMP = 2;

// ===========================================================================

exportFunction("getCustomSound", getCustomSound);
exportFunction("stopCustomSound", stopCustomSound);
exportFunction("playCustomSound", playCustomSound);
exportFunction("setCustomSoundVolume", setCustomSoundVolume);
exportFunction("setCustomSoundPosition", setCustomSoundPosition);
exportFunction("getCustomSoundLength", getCustomSoundLength);
exportFunction("doesCustomSoundExist", doesCustomSoundExist);
exportFunction("getCustomImage", getCustomImage);
exportFunction("getCustomFont", getCustomFont);

// ===========================================================================

class CustomSound {
	constructor(file, loop = false, volume = 1, length = 0) {
		this.filePath = file;
		this.loop = loop;
		this.volume = volume;
		this.length = length; // In seconds
		this.object = null;
	}
}

// ===========================================================================

class CustomImage {
	constructor(filePath, type, width = -1, height = -1) {
		this.filePath = filePath;
		this.width = width;
		this.height = height;
		this.type = type;
	}
}

// ===========================================================================

class CustomDefaultFont {
	constructor(name, size = 12.0, weight = "Regular") {
		this.name = name;
		this.size = size;
		this.weight = weight;
		this.object = lucasFont.createDefaultFont(size, name, weight);
	}
}

// ===========================================================================

class CustomFont {
	constructor(filePath, size = 12.0, weight = "Regular") {
		this.filePath = filePath;
		this.size = size;
		this.weight = weight;
		this.object = loadCustomFont(filePath, size);
	}
}

// ===========================================================================

class RemovedWorldObject {
	constructor(modelName, x, y, z, radius) {
		this.modelName = modelName;
		this.position = new Vec3(x, y, z);
		this.radius = radius;
	}
}

// ===========================================================================

class CustomModel {
	constructor(modelId, filePath) {
		this.filePath = filePath;
		this.modelId = modelId;
	}
}

// ===========================================================================

class CustomTexture {
	constructor(textureName, filePath) {
		this.filePath = filePath;
		this.textureName = textureName;
	}
}

// ===========================================================================

class CustomCollision {
	constructor(objectId, filePath) {
		this.filePath = filePath;
		this.objectId = objectId;
	}
}

// ===========================================================================

class CustomWorldGraphicsRendering {
	constructor(imageName, points) {
		this.imageName = imageName;
		this.points = points;
	}
}

// ===========================================================================

// MAFIA 1 ONLY
class CustomGameFile {
	constructor(gameFilePath, customFilePath) {
		this.gameFilePath = gameFilePath;
		this.customFilePath = customFilePath;
	}
}

// ===========================================================================

class ServerObject {
	constructor(
		modelId,
		positionX,
		positionY,
		positionZ,
		rotationX,
		rotationY,
		rotationZ,
		dimension = -1,
		interior = 0,
		streamDistance = STREAM_DISTANCE_MEDIUM
	) {
		this.modelId = modelId;
		this.position = new Vec3(positionX, positionY, positionZ);
		this.rotation = new Vec3(degToRad(rotationX), degToRad(rotationY), degToRad(rotationZ));
		this.object = false;
		this.dimension = dimension;
		this.interior = interior;
		this.index = -1;
		this.streamDistance = streamDistance;
	}
}

// ===========================================================================

class ServerObjectGroup {
	constructor(
		positionX,
		positionY,
		positionZ,
		rotationX,
		rotationY,
		rotationZ,
		objects,
		dimension = -1,
		interior = 0,
		streamDistance = STREAM_DISTANCE_MEDIUM
	) {
		this.objects = objects;
		this.position = new Vec3(positionX, positionY, positionZ);
		this.rotation = new Vec3(degToRad(rotationX), degToRad(rotationY), degToRad(rotationZ));
		this.dimension = dimension;
		this.interior = interior;
		this.index = -1;
		this.streamDistance = streamDistance;
	}
}

// ===========================================================================

class ServerGate {
	constructor(
		name,
		modelId,
		positionX,
		positionY,
		positionZ,
		rotationX,
		rotationY,
		rotationZ,
		openPositionX,
		openPositionY,
		openPositionZ,
		openRotationX,
		openRotationY,
		openRotationZ,
		dimension = -1,
		interior = 0,
		extra = {}
	) {
		this.object = false;
		this.modelId = modelId;
		this.name = name;
		this.closedPosition = new Vec3(positionX, positionY, positionZ);
		this.closedRotation = new Vec3(degToRad(rotationX), degToRad(rotationY), degToRad(rotationZ));
		this.openPosition = new Vec3(openPositionX, openPositionY, openPositionZ);
		this.openRotation = new Vec3(degToRad(openRotationX), degToRad(openRotationY), degToRad(openRotationZ));
		this.dimension = dimension;
		this.interior = interior;
		this.index = -1;
		this.opened = false;
		this.beingMoved = false;
		this.moveInterpolateRatio = -1.0;
		this.rotateInterpolateRatio = -1.0;
		this.moveInterpolateIncrement = (typeof extra.moveRatioIncrement != "undefined") ? extra.moveRatioIncrement : 0.02;
		this.rotateInterpolateIncrement = (typeof extra.rotateRatioIncrement != "undefined") ? extra.rotateRatioIncrement : 0.02;
		this.openRelative = (typeof extra.openRelative != "undefined") ? extra.openRelative : true;
		this.proximityTriggerDistance = (typeof extra.proximityTriggerDistance != "undefined") ? extra.proximityTriggerDistance : 0.0;
		this.streamDistance = (typeof extra.streamDistance != "undefined") ? extra.streamDistance : STREAM_DISTANCE_MEDIUM;
		this.clientsInRange = [];
	}
}

// ===========================================================================

class ServerSyncedGate {
	constructor(gate1, gate2) {
		this.gate1 = gate1;
		this.gate2 = gate2;
	}
}

// ===========================================================================

class MovingGate {
	constructor(
		gateObjectId,
		gateId,
		startPosition,
		endPosition,
		startRotation,
		endRotation,
		positionInterpolationRatioIncrement,
		rotationInterpolationRatioIncrement
	) {
		this.gateObjectId = gateObjectId;
		this.gateId = gateId;
		this.startPosition = startPosition;
		this.endPosition = endPosition;
		this.startRotation = startRotation;
		this.endRotation = endRotation;
		this.positionInterpolationRatioIncrement = positionInterpolationRatioIncrement;
		this.rotationInterpolationRatioIncrement = rotationInterpolationRatioIncrement;
		this.positionInterpolateRatio = 0.0;
		this.rotationInterpolateRatio = 0.0;
	}
}

// ===========================================================================

bindEventHandler("OnResourceReady", thisResource, function (event, resource) {
	resourceReady = true;
	// IMPORTANT: Started and ready can happen in either order, so both handlers check for the other one, and whichever is last loads
	// the content. Without the resourceInit check, everything could be loaded twice.
	if (resourceStarted && !resourceInit) {
		initResource();
	}
});

// ===========================================================================

bindEventHandler("OnResourceStart", thisResource, function (event, resource) {
	// IMPORTANT: Other resources (v-audio, for example) look for this export to find content resources. Without it, none of this
	// resource's sounds or images can be found.
	exportFunction("isCustomContentResource", function () { return true; });

	// Files already in the cache (unchanged since an earlier join) aren't downloaded again, so they're found from the saved list
	if (downloadedGameFilesEnabled && typeof game.addCustomGameFile != "undefined" && fileExists(downloadedGameFilesListPath, true, false)) {
		let filePaths = null;
		// IMPORTANT: The list is a file on the player's computer and can be damaged. Without the try/catch, that would stop all the
		// custom content from loading.
		try {
			filePaths = JSON.parse(loadTextFile(downloadedGameFilesListPath));
		} catch (error) {
			console.warn(`[${thisResource.name}] Could not read the downloaded game files list: ${error.message}`);
		}

		if (Array.isArray(filePaths)) {
			let folder = downloadedGameFilesFolder.replace(/\\/g, "/");
			if (folder != "" && !folder.endsWith("/")) {
				folder = `${folder}/`;
			}

			// Entries whose file is gone from the cache (or that aren't in the downloaded game files folder) are dropped, and the list is saved without them
			let listChanged = false;
			for (let i in filePaths) {
				if (typeof filePaths[i] != "string" || !fileExists(filePaths[i], true, false)) {
					listChanged = true;
					continue;
				}

				let filePath = filePaths[i].replace(/\\/g, "/");
				let gameFilePath = (filePath.toLowerCase().indexOf(folder.toLowerCase()) == 0) ? filePath.substring(folder.length).replace(/\//g, "\\") : "";
				if (
					gameFilePath == ""
					|| downloadedGameFiles.some(downloadedGameFile => downloadedGameFile.customFilePath.toLowerCase() == filePath.toLowerCase())
				) {
					listChanged = true;
					continue;
				}

				downloadedGameFiles.push(new CustomGameFile(gameFilePath, filePath));
			}

			if (listChanged) {
				saveTextFile(downloadedGameFilesListPath, JSON.stringify(downloadedGameFiles.map(downloadedGameFile => downloadedGameFile.customFilePath)));
			}
		}
	}

	resourceStarted = true;
	if (resourceReady && !resourceInit) {
		initResource();
	}
});

// ===========================================================================

bindEventHandler("OnResourceStop", thisResource, function (event, resource) {
	if (game.game <= V_GAME_GTA_VC) {
		game.undoEntityInvisibilitySettings();
		groundSnow.clearModelExclusions();
	}

	if (typeof game.removeCustomGameFile != "undefined") {
		// IMPORTANT: Puts the game's own files back. Without this, Mafia 1 keeps using the custom ones after the resource stops, also
		// on other servers, until the game is restarted.
		for (let i in customGameFiles) {
			game.removeCustomGameFile(customGameFiles[i].gameFilePath, customGameFiles[i].customFilePath);
		}

		for (let i in downloadedGameFiles) {
			game.removeCustomGameFile(downloadedGameFiles[i].gameFilePath, downloadedGameFiles[i].customFilePath);
		}
	}
});

// ===========================================================================

// The custom world graphics are only for GTA III and Vice City
if (game.game <= V_GAME_GTA_VC) {
	addEventHandler("OnDrawHUD", function (event) {
		renderCustomWorldGraphics();
	});
}

// ===========================================================================

addEventHandler("OnResourceFileDownloadComplete", function (event, resource, fileName) {
	if (resource != thisResource) {
		return false;
	}

	if (!downloadedGameFilesEnabled || typeof game.addCustomGameFile == "undefined") {
		return false;
	}

	// IMPORTANT: Both slash styles are made the same before comparing. Without this, a downloaded file's path may not match the
	// folder, and it's never used.
	let folder = downloadedGameFilesFolder.replace(/\\/g, "/");
	if (folder != "" && !folder.endsWith("/")) {
		folder = `${folder}/`;
	}

	// Only files in the downloaded game files folder are game files
	let filePath = fileName.replace(/\\/g, "/");
	if (filePath.toLowerCase().indexOf(folder.toLowerCase()) != 0) {
		return false;
	}

	let gameFilePath = filePath.substring(folder.length).replace(/\//g, "\\");
	if (gameFilePath == "") {
		return false;
	}

	for (let i in downloadedGameFiles) {
		if (downloadedGameFiles[i].customFilePath.toLowerCase() == filePath.toLowerCase()) {
			return false;
		}
	}

	downloadedGameFiles.push(new CustomGameFile(gameFilePath, filePath));
	saveTextFile(downloadedGameFilesListPath, JSON.stringify(downloadedGameFiles.map(downloadedGameFile => downloadedGameFile.customFilePath)));
});

// ===========================================================================

addNetworkHandler("moveGate", function (
	gateObjectId,
	gateId,
	startPosition,
	endPosition,
	startRotation,
	endRotation,
	positionInterpolationRatioIncrement,
	rotationInterpolationRatioIncrement
) {
	movingGates.push(new MovingGate(
		gateObjectId,
		gateId,
		startPosition,
		endPosition,
		startRotation,
		endRotation,
		positionInterpolationRatioIncrement,
		rotationInterpolationRatioIncrement
	));
});

// ===========================================================================

function initResource() {
	resourceInit = true;

	for (let i in customImages) {
		let imageFile = openFile(customImages[i].filePath);
		customImages[i].object = null;
		if (imageFile != null) {
			if (customImages[i].fileType == IMAGE_TYPE_BMP) {
				customImages[i].object = drawing.loadBMP(imageFile);
			} else {
				customImages[i].object = drawing.loadPNG(imageFile);
			}
			// IMPORTANT: Closes each file after loading it. Without this, every image, texture and model file stays open until the game
			// closes.
			imageFile.close();
		}
	}

	// IMPORTANT: Each of these functions only exists on some games. Without these checks, the first missing one stops everything
	// after it from loading.
	if (typeof game.loadTXD != "undefined") {
		for (let i in customTextures) {
			let textureName = `${customTextures[i].textureName}`;
			let txdFile = openFile(customTextures[i].filePath);
			if (txdFile != null) {
				game.loadTXD(textureName, txdFile);
				txdFile.close();
			}
		}
	}

	if (typeof game.loadDFF != "undefined") {
		for (let i in customModels) {
			let dffFile = openFile(customModels[i].filePath);
			if (dffFile != null) {
				game.loadDFF(customModels[i].modelId, dffFile);
				dffFile.close();
			}
		}
	}

	if (typeof game.loadCOL != "undefined") {
		for (let i in customCollisions) {
			let colFile = openFile(customCollisions[i].filePath);
			if (colFile != null) {
				game.loadCOL(colFile, customCollisions[i].objectId);
				colFile.close();
			}
		}
	}

	if (typeof game.removeWorldObject != "undefined") {
		for (let i in removedWorldObjects) {
			game.removeWorldObject(removedWorldObjects[i].modelName, removedWorldObjects[i].position, removedWorldObjects[i].radius);
		}
	}

	if (typeof groundSnow != "undefined") {
		if (typeof groundSnow.excludeModel != "undefined") {
			for (let i in excludedSnowModels) {
				groundSnow.excludeModel(excludedSnowModels[i]);
			}
		}
	}

	if (typeof game.setCustomText != "undefined") {
		for (let i in customGameTexts) {
			game.setCustomText(customGameTexts[i][0], customGameTexts[i][1]);
		}
	}

	// Mafia 1
	if (typeof game.addCustomGameFile != "undefined") {
		for (let i in customGameFiles) {
			game.addCustomGameFile(customGameFiles[i].customFilePath, customGameFiles[i].gameFilePath);
		}

		for (let i in downloadedGameFiles) {
			game.addCustomGameFile(downloadedGameFiles[i].customFilePath, downloadedGameFiles[i].gameFilePath);
		}
	}

	customWorldGraphicsReady = true;
	createAllServerObjects();
}

// ===========================================================================

addEventHandler("OnResourceStart", function (event, resource) {
	let resources = getResources();
	for (let i in resources) {
		if (resources[i].isStarted && resources[i].isReady && resources[i].name != thisResource.name) {
			if (typeof resources[i].exports.isCustomContentResource != "undefined") {
				if (!otherContentResources.includes(resources[i].name)) {
					otherContentResources.push(resources[i].name);
				}
			} else {
				if (otherContentResources.includes(resources[i].name)) {
					otherContentResources.splice(otherContentResources.indexOf(resources[i].name), 1);
				}
			}
		}
	}
});

// ===========================================================================

function getCustomSound(soundName) {
	if (typeof customSounds[soundName] == "undefined") {
		return null;
	}

	let soundFile = openFile(customSounds[soundName].filePath);
	if (soundFile == null) {
		console.error(`[${thisResource.name}] Could not open sound file: ${customSounds[soundName].filePath}`);
		return null;
	}

	let soundObject = null;
	if (customSounds[soundName].length > 0) {
		try {
			soundObject = audio.createSound(soundFile, customSounds[soundName].loop);
		} catch (error) {
			console.error(`[${thisResource.name}] Error creating sound object from URL: ${error.message}`);
			soundFile.close();
			return null;
		}
	} else {
		try {
			soundObject = audio.createSoundFromURL(customSounds[soundName].filePath, customSounds[soundName].loop);
		} catch (error) {
			console.error(`[${thisResource.name}] Error creating sound object from URL: ${error.message}`);
			soundFile.close();
			return null;
		}
	}

	soundFile.close();
	return soundObject;
}

// ===========================================================================

function doesCustomSoundExist(soundName) {
	if (typeof customSounds[soundName] != "undefined") {
		return true;
	}

	return false;
}

// ===========================================================================

function getCustomSoundLength(soundName) {
	if (typeof customSounds[soundName] != "undefined") {
		return customSounds[soundName].length; // Return the length in seconds
	}
	return 0;
}

// ===========================================================================

function playCustomSound(soundName) {
	let soundObject = getCustomSound(soundName);

	if (soundObject != null) {
		soundObject.volume = volume;
		soundObject.play();
		return soundObject;
	}
	return false;
}

// ===========================================================================

function setCustomSoundVolume(soundName, volume = 0.5) {
	let soundObject = getCustomSound(soundName);

	if (soundObject != null) {
		soundObject.volume = volume;
	}
	return volume;
}

// ===========================================================================

function setCustomSoundPosition(soundName, position = 0) {
	let soundObject = getCustomSound(soundName);

	if (soundObject != null) {
		soundObject.position = position;
	}
	return false;
}

// ===========================================================================

function stopCustomSound(soundName) {
	let soundObject = getCustomSound(soundName);

	if (soundObject != null) {
		soundObject.stop();
	}
	return false;
}

// ===========================================================================

function getCustomImage(imageName) {
	if (typeof customImages[imageName] != "undefined") {
		if (customImages[imageName].object != null) {
			return customImages[imageName].object;
		}
	}
	return false;
}

// ===========================================================================

function getCustomFont(fontName) {
	if (typeof customFonts[fontName] != "undefined") {
		if (customFonts[fontName].object != null) {
			return customFonts[fontName].object;
		}
	}
	return false;
}

// ===========================================================================

function loadCustomFont(fontPath, size) {
	let font = null;
	let fontStream = openFile(fontPath);
	if (fontStream != null) {
		font = lucasFont.createFont(fontStream, size);
		fontStream.close();
	}

	return font;
}

// ===========================================================================

function renderCustomWorldGraphics() {
	// IMPORTANT: This runs every frame, also before the images are loaded. Without this check, it tries to draw images that aren't
	// there yet.
	if (!customWorldGraphicsReady) {
		return false;
	}

	if (game.game > V_GAME_GTA_VC) {
		return false;
	}

	for (let i in worldGraphicsRenderings) {
		let image = getCustomImage(worldGraphicsRenderings[i].imageName);
		if (image != false) {
			game.rwRenderStateSet(rwRENDERSTATEFOGENABLE, 1);
			game.rwRenderStateSet(rwRENDERSTATEZWRITEENABLE, 1);
			game.rwRenderStateSet(rwRENDERSTATEVERTEXALPHAENABLE, 1);
			game.rwRenderStateSet(rwRENDERSTATESRCBLEND, rwBLENDSRCALPHA);
			game.rwRenderStateSet(rwRENDERSTATEDESTBLEND, rwBLENDINVSRCALPHA);
			game.rwRenderStateSet(rwRENDERSTATETEXTURERASTER, image);
			game.rwRenderStateSet(rwRENDERSTATETEXTUREFILTER, rwFILTERLINEAR);
			game.rwRenderStateSet(rwRENDERSTATEVERTEXALPHAENABLE, 1);
			game.rwRenderStateSet(rwRENDERSTATETEXTUREADDRESS, rwTEXTUREADDRESSCLAMP);

			graphics.drawQuad3D(
				worldGraphicsRenderings[i].points[0],
				worldGraphicsRenderings[i].points[1],
				worldGraphicsRenderings[i].points[2],
				worldGraphicsRenderings[i].points[3],
				COLOUR_WHITE,
				COLOUR_WHITE,
				COLOUR_WHITE,
				COLOUR_WHITE
			);
		}
	}
}

// ===========================================================================

function checkMovingGates() {
	for (let i in movingGates) {
		if (movingGates[i].positionInterpolateRatio <= 1.0) {
			movingGates[i].positionInterpolateRatio = movingGates[i].positionInterpolateRatio + movingGates[i].positionInterpolationRatioIncrement;
			movingGates[i].rotationInterpolateRatio = movingGates[i].rotationInterpolateRatio + movingGates[i].rotationInterpolationRatioIncrement;
			getElementFromId(movingGates[i].gateObjectId).position = movingGates[i].startPosition.interpolate(
				movingGates[i].endPosition,
				movingGates[i].positionInterpolateRatio
			);
			getElementFromId(movingGates[i].gateObjectId).setRotation(movingGates[i].startRotation.interpolate(
				movingGates[i].endRotation,
				movingGates[i].rotationInterpolateRatio
			));
		} else {
			movingGates[i].positionInterpolateRatio = -1.0;
			movingGates[i].rotationInterpolateRatioIncrement = -1.0;

			//triggerNetworkEvent("moveGateFinished", movingGates[i].gateId);
			movingGates.splice(i, 1);
		}
	}
}

// ===========================================================================

function createAllServerObjects() {
	for (let i in serverObjects) {
		serverObjects[i].index = i;
		// IMPORTANT: The object is kept in the list so it can be found and moved later. Without this, there's no way to get to it
		// after it's created.
		serverObjects[i].object = game.createObject(serverObjects[i].modelId, serverObjects[i].position);
		serverObjects[i].object.rotation = serverObjects[i].rotation;
		serverObjects[i].object.streamInDistance = serverObjects[i].streamDistance;
		// IMPORTANT: Has to be a bit further than the stream in distance. If they're the same, objects flicker in and out for players
		// right at the edge.
		serverObjects[i].object.streamOutDistance = serverObjects[i].streamDistance + 50.0;

		if (serverObjects[i].interior != -1) {
			serverObjects[i].object.interior = serverObjects[i].interior;
		}

		if (serverObjects[i].dimension == -1) {
			serverObjects[i].object.netFlags.onAllDimensions = true;
		} else {
			serverObjects[i].object.dimension = serverObjects[i].dimension;
			serverObjects[i].object.netFlags.onAllDimensions = false;
		}
	}

	for (let i in serverObjectGroups) {
		serverObjectGroups[i].index = i;
		for (let j in serverObjectGroups[i].objects) {
			serverObjectGroups[i].objects[j].index = i;
			serverObjectGroups[i].objects[j].object = game.createObject(
				serverObjectGroups[i].objects[j].modelId,
				applyOffsetToVector(serverObjectGroups[i].position, serverObjectGroups[i].objects[j].position)
			);
			serverObjectGroups[i].objects[j].object.rotation = applyOffsetToVector(serverObjectGroups[i].rotation, serverObjectGroups[i].objects[j].rotation);
			serverObjectGroups[i].objects[j].object.streamInDistance = serverObjectGroups[i].objects[j].streamDistance;
			serverObjectGroups[i].objects[j].object.streamOutDistance = serverObjectGroups[i].objects[j].streamDistance + 50.0;

			if (serverObjectGroups[i].objects[j].interior != -1) {
				serverObjectGroups[i].objects[j].object.interior = serverObjectGroups[i].objects[j].interior;
			}

			if (serverObjectGroups[i].objects[j].dimension == -1) {
				serverObjectGroups[i].objects[j].object.netFlags.onAllDimensions = true;
			} else {
				serverObjectGroups[i].objects[j].object.dimension = serverObjectGroups[i].dimension;
				serverObjectGroups[i].objects[j].object.netFlags.onAllDimensions = false;
			}
		}
	}

	for (let i in serverGates) {
		serverGates[i].index = i;
		serverGates[i].object = game.createObject(serverGates[i].modelId, serverGates[i].closedPosition);
		serverGates[i].object.rotation = serverGates[i].closedRotation;
		serverGates[i].object.streamInDistance = serverGates[i].streamDistance;
		serverGates[i].object.streamOutDistance = serverGates[i].streamDistance + 50.0;

		if (serverGates[i].object.interior != -1) {
			serverGates[i].object.interior = serverGates[i].interior;
		}

		if (serverGates[i].dimension == -1) {
			serverGates[i].object.netFlags.onAllDimensions = true;
		} else {
			serverGates[i].object.dimension = serverGates[i].dimension;
			serverGates[i].object.netFlags.onAllDimensions = false;
		}
	}
}

// ===========================================================================

function degToRad(deg) {
	return deg * Math.PI / 180;
}

// ===========================================================================

function radToDeg(rad) {
	return rad * 180 / Math.PI;
}

// ===========================================================================

function applyOffsetToVector(position, position2) {
	return new Vec3(position.x + position2.x, position.y + position2.y, position.z + position2.z);
}

// ===========================================================================

function getOffsetFromVector(position2, position) {
	return new Vec3(position.x - position2.x, position.y - position2.y, position.z - position2.z);
}

// ===========================================================================

function triggerServerGate(gateName, force = false, open = true) {
	let gateId = getServerGateByName(gateName);
	moveServerGate(gateId, !serverGates[gateId].opened, true);
}

// ===========================================================================

function getServerGateByName(gateName) {
	for (let i in serverGates) {
		if (serverGates[i].name.toLowerCase() == gateName.toLowerCase()) {
			return i;
		}
	}
}

// ===========================================================================

function moveServerGate(gateId, open = true, applyToSyncedGates = true) {
	let startPosition = (open) ? serverGates[gateId].closedPosition : applyOffsetToVector(serverGates[gateId].closedPosition, serverGates[gateId].openPosition);
	let endPosition = (open) ? applyOffsetToVector(serverGates[gateId].closedPosition, serverGates[gateId].openPosition) : serverGates[gateId].closedPosition;

	let startRotation = (open) ? serverGates[gateId].closedRotation : applyOffsetToVector(serverGates[gateId].closedRotation, serverGates[gateId].openRotation);
	let endRotation = (open) ? applyOffsetToVector(serverGates[gateId].closedRotation, serverGates[gateId].openRotation) : serverGates[gateId].closedRotation;

	if (serverGates[gateId].object.syncer == -1) {
		serverGates[gateId].object.position = endPosition;
		serverGates[gateId].object.setRotation(endPosition);
		return false;
	}

	serverGates[gateId].opened = open;
	triggerNetworkEvent(
		"moveGate",
		null,
		serverGates[gateId].object.id,
		gateId,
		startPosition,
		endPosition,
		startRotation,
		endRotation,
		serverGates[gateId].moveInterpolateIncrement,
		serverGates[gateId].rotateInterpolateIncrement
	);

	if (applyToSyncedGates == true) {
		for (let i in serverSyncedGates) {
			if (serverSyncedGates[i].gate1 == serverGates[gateId].name) {
				moveServerGate(getServerGateByName(serverSyncedGates[i].gate2), open, false);
			}
		}
	}
}

// ===========================================================================

addNetworkHandler("moveGateFinished", function (client, gateId) {
	if (serverGates[gateId].object.syncer == client.index) {
		serverGates[gateId].beingMoved = false;
	}
});

// ===========================================================================
