/**
 * @file client.js
 * @side client
 * @see symbols/v-audio-client.md for symbol and line-range map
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

// Each channel is an element data key holding [String url, Float distance, Bool loop = true, Float outsideVolume = 1.0, Float outsideDistance = distance]
// outsideVolume and outsideDistance are only used on vehicles, for players who aren't in it (so music can be muffled with the windows up)
// "v.audio" is for persistent sounds (radio stations), "v.audio.fx" for one-shots (dispatch, announcements)
// so they can play on the same element without replacing each other
const audioChannels = ["v.audio", "v.audio.fx"];

const audioScanInterval = 250; // ms between searches for elements with audio, so a sound can start this much later
const audioUpdateInterval = 50; // ms between volume updates for the elements that have audio

let audioElements = []; // Elements with audio data or a playing sound, updated every audioScanInterval

let audioVolume = 0.5;
let startTime = 0;
let extraContentResources = [];
let errorURL = [];
let noVolumeWarning = [];

// ===========================================================================

exportFunction("setVolume", function (volume) {
	audioVolume = volume;
});

// ===========================================================================

exportFunction("getVolume", function () {
	return audioVolume;
});

// ===========================================================================

bindEventHandler("OnResourceStart", thisResource, function (event, resource) {
	console.log(`[${thisResource.name}] Resource started: ${thisResource.name}`);

	if (isConnected) {
		// IMPORTANT: Started and ready can happen in either order, so both handlers ask for the start time and check for the other
		// one. The start time is needed before any sound can play. If it's never requested, all audio stays silent.
		if (startTime == 0 && thisResource.isReady) {
			triggerNetworkEvent("v.audio.startTime");
		}
	} else {
		startTime = sdl.ticks; // Fallback to current time if not connected
	}
});

// ===========================================================================

bindEventHandler("OnResourceReady", thisResource, function (event, resource) {
	if (isConnected) {
		if (startTime == 0 && thisResource.isStarted) {
			triggerNetworkEvent("v.audio.startTime");
		}
	} else {
		startTime = sdl.ticks; // Fallback to current time if not connected
	}
});

// ===========================================================================

addEventHandler("OnResourceStart", function (event, resource) {
	//console.log(`[${thisResource.name}] Resource started: ${resource.name}. Checking for custom content resources ...`);
	let resources = getResources();
	//console.log(`[${thisResource.name}] ${resources.length} resources total.`);
	for (let i in resources) {
		if (resources[i] != null) {
			//console.log(`[${thisResource.name}] Checking resource ${resources[i].name}: isStarted=${resources[i].isStarted}, isReady=${resources[i].isReady}`);
			if (resources[i].isStarted && resources[i].isReady) {
				if (typeof resources[i].exports.isCustomContentResource != "undefined") {
					//console.log(`[${thisResource.name}] Resource ${resources[i].name} is a custom content resource.`);
					if (!extraContentResources.includes(resources[i].name)) {
						//console.log(`[${thisResource.name}] Adding resource ${resources[i].name} to extraContentResources.`);
						extraContentResources.push(resources[i].name);
					}
				} else {
					//console.log(`[${thisResource.name}] Resource ${resources[i].name} is not a custom content resource.`);
					if (extraContentResources.includes(resources[i].name)) {
						//console.log(`[${thisResource.name}] Removing resource ${resources[i].name} from extraContentResources.`);
						extraContentResources.splice(extraContentResources.indexOf(resources[i].name), 1);
					}
				}
			}
		}
	}
});

// ===========================================================================

// IMPORTANT: Stops every sound this resource started. Without this, sounds keep playing after a restart with nothing left to control
// them.
bindEventHandler("OnResourceStop", thisResource, function (event, resource) {
	getElementsByType(ELEMENT_ELEMENT).forEach((element) => {
		audioChannels.forEach(channel => stopElementAudio(element, channel));
	});
});

// ===========================================================================

// IMPORTANT: Stops the sound when its element leaves this player's range. Without this, the sound keeps playing at its last volume
// for an element that's gone.
addEventHandler("OnElementStreamOut", function (event, element) {
	audioChannels.forEach(channel => stopElementAudio(element, channel));
});

// ===========================================================================

addEventHandler("OnElementDestroy", function (event, element) {
	audioChannels.forEach(channel => stopElementAudio(element, channel));

	if (audioElements.length > 0) {
		audioElements = audioElements.filter(audioElement => audioElement != element);
	}
});

// ===========================================================================

setInterval(function () {
	if (startTime == 0) {
		return;
	}

	// An element whose audio data was removed stays in the list until its sound is stopped
	audioElements = getElementsByType(ELEMENT_ENTITY).filter(element => audioChannels.some(channel => element.getData(channel) != null
		|| element.getData(`${channel}.url`) != null));
}, audioScanInterval);

// ===========================================================================

setInterval(function () {
	if (startTime == 0) {
		return;
	}

	audioElements.forEach(element => {
		// Not available on every game
		if (element.isSpawned === false) {
			return;
		}

		audioChannels.forEach(channel => {
			// IMPORTANT: One element that isn't spawned would otherwise throw and end the loop. Without the try/catch, every element
			// after it gets no volume update.
			try {
				updateAudioSounds(element, channel);
			} catch (error) {
				// Position isn't available while the element isn't spawned
			}
		});
	});
}, audioUpdateInterval);

// ===========================================================================

function getLocalPlayerPosition() {
	// In Mafia 1, ped position is bugged if they're in a vehicle
	// So we use the vehicle position instead

	if (localPlayer == null) {
		return false;
	}

	if (game.game == V_GAME_MAFIA_ONE) {
		if (localPlayer.vehicle != null) {
			return localPlayer.vehicle.position;
		}
	}

	return localPlayer.position;
}

// ===========================================================================

addNetworkHandler("v.audio.startTime", function (timeStamp) {
	startTime = timeStamp;
});

// ===========================================================================

function stopElementAudio(element, channel = "v.audio") {
	if (element.getData(`${channel}.obj`) != null) {
		element.getData(`${channel}.obj`).stop();
		element.removeData(`${channel}.obj`);
	}
	element.removeData(`${channel}.url`);
	element.removeData(`${channel}.streamFrom`);
}

// ===========================================================================

function setElementAudio(element, url, loop = true, channel = "v.audio") {
	let isInternetAudio = false;

	if (startTime == 0) {
		return false;
	}

	if (typeof element === "number") {
		element = getElementFromId(element);
	}

	if (element == null) {
		console.error(`[${thisResource.name}] Element is null or undefined. Cannot set audio for element.`);
		return false;
	}

	// IMPORTANT: Stops the old sound before a new one replaces it. Without this, the old sound object is lost and can't be stopped,
	// so both play over each other.
	if (element.getData(`${channel}.obj`) != null) {
		console.log(`[${thisResource.name}] Stopping existing audio for element ${element.id} before setting new audio.`);
		stopElementAudio(element, channel);
	}

	if (url == "" || url == null) {
		console.error(`[${thisResource.name}] No audio URL provided for element ${element.id}.`);
		return false;
	}

	let extraContentResource = null;
	let soundFile = null;
	let isStreaming = false;
	if (url.toLowerCase().indexOf("http://") == -1 && url.toLowerCase().indexOf("https://") == -1) {
		extraContentResource = getResources()
			.filter(resource => resource != null)
			// A resource that's still downloading is only usable if it can tell whether a sound has arrived
			.filter(resource => resource.isStarted == true && typeof resource.exports.isCustomContentResource != "undefined"
				&& (resource.isReady == true || typeof resource.exports.isCustomSoundDownloaded != "undefined"))
			.filter(resource => typeof resource.exports.getCustomSound != "undefined")
			.find(resource => resource.exports.doesCustomSoundExist(url) != false);

		if (extraContentResource != undefined) {
			// Checked first, so a download finishing in between is still picked up by the next update
			isStreaming = typeof extraContentResource.exports.isCustomSoundDownloaded != "undefined"
				&& !extraContentResource.exports.isCustomSoundDownloaded(url);
			soundFile = extraContentResource.exports.getCustomSound(url);
		}
	} else {
		isInternetAudio = true;
		soundFile = audio.createSoundFromURL(url, loop);
	}

	if (soundFile == null) {
		// Not downloaded yet and nothing to stream, so try again on the next update
		if (isStreaming) {
			return false;
		}

		// IMPORTANT: Each bad URL is only logged once. This runs many times a second, so without this check the console is flooded.
		if (!errorURL.includes(url)) {
			console.error(`[${thisResource.name}] Could not get audio file for URL: ${url}`);
			errorURL.push(url);
		}
		return false;
	}

	element.setData(`${channel}.obj`, soundFile);
	element.setData(`${channel}.url`, url);
	if (isStreaming) {
		element.setData(`${channel}.streamFrom`, extraContentResource.name);
	}
	// IMPORTANT: Starts silent until updateAudioSounds works out the distance. Without this, every new sound starts with a loud
	// burst, however far away it is.
	soundFile.volume = 0;

	// A stream can't seek, so only files are synced
	if (isInternetAudio == false && !isStreaming && loop) {
		let fileLength = 0;
		if (typeof extraContentResource.exports.getCustomSoundLength == "undefined") {
			if (!noVolumeWarning.includes(extraContentResource.name)) {
				console.warn(`[${thisResource.name}] Extra content resource "${extraContentResource.name}" does not export getCustomSoundLength! Without an audio file length, the audio will NOT be synced together for all players!`);
				noVolumeWarning.push(extraContentResource.name);
			}
		} else {
			fileLength = extraContentResource.exports.getCustomSoundLength(url);
		}

		if (fileLength != 0) {
			// IMPORTANT: Works out how far into the sound everyone should be from the server's start time. Without this, each player
			// hears the same radio station at a different point.
			let position = (new Date().getTime() / 1000 - startTime) % fileLength;
			console.log(`[${thisResource.name}] Setting audio seek position for element ${element.id} to ${position}/${fileLength}`);
			soundFile.position = position;
		}
	}
	soundFile.play();
	return true;
}

// ===========================================================================

function updateAudioSounds(element, channel = "v.audio") {
	let audioData = element.getData(channel);

	if (audioData == null || audioData[0] == "") {
		if (element.getData(`${channel}.url`) != null) {
			stopElementAudio(element, channel);
		}
		return false;
	}

	if (localPlayer == null) {
		if (element.getData(`${channel}.obj`) != null) {
			element.getData(`${channel}.obj`).volume = 0;
		}
		return false;
	}

	// New sound, or the URL on this element changed (e.g. next dispatch message)
	// IMPORTANT: Only starts a sound when it's new or its URL changed. Without this check, it restarts on every update and never gets
	// past the first few milliseconds.
	// A streamed sound is also restarted once its file has downloaded, to switch over to the file
	if (element.getData(`${channel}.url`) != audioData[0] || isStreamedSoundDownloaded(element, channel)) {
		if (!setElementAudio(element, audioData[0], audioData.length > 2 ? audioData[2] != false : true, channel)) {
			return false;
		}
	}

	let soundFile = element.getData(`${channel}.obj`);
	if (soundFile == null) {
		return false;
	}

	let maxDistance = audioData[1];
	let volumeScale = 1.0;

	// Optional muffling for players who aren't inside the element (a vehicle with its windows up)
	if (isLocalPlayerOutsideAudioElement(element)) {
		if (audioData.length > 3 && typeof audioData[3] == "number") {
			volumeScale = audioData[3];
		}

		if (audioData.length > 4 && typeof audioData[4] == "number" && audioData[4] >= 0) {
			maxDistance = audioData[4];
		}
	}

	if (volumeScale <= 0) {
		soundFile.volume = 0;
	} else if (audioData[1] <= 0) {
		// No distance, heard everywhere
		soundFile.volume = (audioVolume / 100) * volumeScale;
	} else if (maxDistance <= 0) {
		soundFile.volume = 0;
	} else {
		let distance = element.position.distance(getLocalPlayerPosition());
		if (distance <= maxDistance) {
			let distancePercent = (maxDistance - distance) / maxDistance * 100;
			soundFile.volume = (audioVolume / 100) * distancePercent * volumeScale;
		} else {
			soundFile.volume = 0;
		}
	}
}

// ===========================================================================

function isStreamedSoundDownloaded(element, channel) {
	let resourceName = element.getData(`${channel}.streamFrom`);
	if (resourceName == null) {
		return false;
	}

	let resource = getResources().find(resource => resource != null && resource.name == resourceName);
	if (resource == undefined || !resource.isStarted || typeof resource.exports.isCustomSoundDownloaded == "undefined") {
		return false;
	}

	return resource.exports.isCustomSoundDownloaded(element.getData(`${channel}.url`));
}

// ===========================================================================

function isLocalPlayerOutsideAudioElement(element) {
	if (!element.isType(ELEMENT_VEHICLE)) {
		return false;
	}

	return (localPlayer == null || localPlayer.vehicle != element);
}

// ===========================================================================
