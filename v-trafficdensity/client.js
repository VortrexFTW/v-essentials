/**
 * @file client.js
 * @side client
 */

"use strict";

// ----------------------------------------------------------------------------

addNetworkHandler("v.peddensity", (amount) => {
	// IMPORTANT: The server config uses percentages, but the game wants a multiplier (1.0 is normal). Without the / 100, a value of
	// 100 gives 100 times the normal amount.
	natives.setPedDensityMultiplier(amount / 100);
});

// ----------------------------------------------------------------------------

addNetworkHandler("v.cardensity", (amount) => {
	natives.setRandomCarDensityMultiplier(amount / 100);
	natives.setCarDensityMultiplier(amount / 100);
});

// ----------------------------------------------------------------------------

addNetworkHandler("v.parkedcardensity", (amount) => {
	natives.setParkedCarDensityMultiplier(amount / 100);
});

// ----------------------------------------------------------------------------

addNetworkHandler("v.parkedcarnum", (amount) => {
	natives.overrideNumberOfParkedCars(amount);
});

// ----------------------------------------------------------------------------

addNetworkHandler("v.forcecloseparkedcars", (state) => {
	natives.forceGenerateParkedCarsTooCloseToOthers(state);
});

// ----------------------------------------------------------------------------

addNetworkHandler("v.dontsuppresscarmodels", (state) => {
	natives.dontSuppressAnyCarModels(state);
});

// ----------------------------------------------------------------------------
