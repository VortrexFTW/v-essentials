// IMPORTANT: Passes the change on to every client (null means everyone). Without this, only the player who toggled their HUD sees
// any difference. The id and enabled values come from the client and aren't checked, so a modified client can hide other players'
// names.
addNetworkHandler(`sb.hidename`, function (client, id, enabled) {
	console.log("Hiding name for ID: " + id);
	triggerNetworkEvent(`sb.hidename`, null, id, enabled);
});
