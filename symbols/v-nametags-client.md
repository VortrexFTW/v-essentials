# v-nametags/client.js

- Side: `client` | Lines: 257
- Top globals: `V_GAME_GTA_III` (L12), `V_GAME_GTA_VC` (L13), `V_GAME_GTA_SA` (L14), `V_GAME_GTA_UG` (L15), `V_GAME_GTA_IV` (L16), `V_GAME_GTA_IV_EFLC` (L17), `V_GAME_GTA_V` (L18), `V_GAME_MAFIA_ONE` (L19), `V_GAME_MAFIA_TWO` (L20), `V_GAME_MAFIA_THREE` (L21), `V_GAME_MAFIA_ONE_DE` (L22), `nametagFont` (L27), `afkStatusFont` (L28), `pingFont` (L29), `nametagDistance` (L30), `nametagWidth` (L31), `nametagColour` (L33)
- Events: `OnResourceReady` (L45), `OnDrawnHUD` (L237)
- Net handlers: `armour` (L229)

## Functions

| Function | Lines |
| --- | --- |
| `createColour(alpha, red, green, blue)` | L58-L60 |
| `getDistance(pos1, pos2)` | L64-L69 |
| `drawNametag(screenPos, health, armour, text, ping, alpha,...)` | L73-L151 |
| `updateNametags(element, playerPos)` | L155-L214 |
| `getClientFromPlayer(player)` | L218-L225 |
