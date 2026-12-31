/**
 * @file client.js
 * @side client
 */

"use strict";

// ===========================================================================

let logoImagePath = (typeof gta != "undefined") ? "gtac-logo.png" : "mafiac-logo.png";
let logoImage = null;
let logoPos = new Vec2(game.width - 132, game.height - 132);
let logoSize = new Vec2(128, 128);
let logoEnabled = true;

// ===========================================================================

bindEventHandler("OnResourceReady", thisResource, function (event, resource) {
	logoImage = loadLogoImage();
});

// ===========================================================================

addEventHandler("OnDrawnHUD", function () {
	// IMPORTANT: The image is only there once the resource is ready. Without this check, a plain white box is drawn until then, or
	// for good if the file is missing.
	if (logoImage != null && logoEnabled == true) {
		graphics.drawRectangle(logoImage, logoPos, logoSize);
	}
});

// ===========================================================================

function loadLogoImage() {
	let logoStream = openFile(logoImagePath);
	let tempLogoImage = null;
	if (logoStream != null) {
		tempLogoImage = graphics.loadPNG(logoStream);
		logoStream.close();
	}

	return tempLogoImage;
}

// ===========================================================================
