# v-admin/server.js

- Side: `server` | Lines: 895
- Top globals: `V_GAME_GTA_III` (L12), `V_GAME_GTA_VC` (L13), `V_GAME_GTA_SA` (L14), `V_GAME_GTA_UG` (L15), `V_GAME_GTA_IV` (L16), `V_GAME_GTA_IV_EFLC` (L17), `V_GAME_GTA_V` (L18), `V_GAME_MAFIA_ONE` (L19), `V_GAME_MAFIA_TWO` (L20), `V_GAME_MAFIA_THREE` (L21), `V_GAME_MAFIA_ONE_DE` (L22), `scriptConfig` (L26), `configFileName` (L27), `logMessagePrefix` (L28), `returnScriptsToClient` (L30)
- Events: `onPlayerJoin` (L63), `onPlayerJoined` (L68)
- Net handlers: `receiveGameScripts` (L655), `v.admin.token` (L793)
- Commands: `/kick` (L79), `/scripts` (L110), `/ban` (L139), `/unban` (L179), `/a` (L210), `/announce` (L223), `/blockscript` (L240), `/makeadmin` (L261), `/trainers` (L340), `/ip` (L383), `/geoip` (L406), `/reloadadmins` (L446), `/reloadbans` (L455)

## Functions

| Function | Lines |
| --- | --- |
| `messageAdmins(messageText)` | L465-L473 |
| `messageAnnounce(messageText)` | L477-L479 |
| `messageAdmin(messageText, client, colour)` | L483-L490 |
| `getClientFromParams(params)` | L494-L516 |
| `saveConfig()` | L520-L530 |
| `logInfo(messageText)` | L534-L536 |
| `logWarn(messageText)` | L540-L542 |
| `logError(messageText)` | L546-L548 |
| `loadConfig()` | L556-L579 |
| `isAdminIP(ip)` | L583-L585 |
| `isAdminName(name)` | L589-L591 |
| `isAdminToken(token)` | L595-L597 |
| `applyBansToServer()` | L603-L608 |
| `removeBansFromServer()` | L612-L616 |
| `escapeJSONString(str)` | L620-L629 |
| `applyAdminPermissions()` | L633-L645 |
| `requestGameScripts(targetClient)` | L649-L651 |
| `addBlockedScript(scriptName)` | L669-L672 |
| `sendClientBlockedScripts(client)` | L676-L678 |
| `fixMissingConfigStuff(checkOldConfig = true)` | L682-L765 |
| `generateRandomString(length, characters = "ABCDEFGHIJKLMNOPQRSTUVW...)` | L769-L776 |
| `getTokenFromName(name)` | L780-L783 |
| `getTokenFromIP(ip)` | L787-L789 |
| `areTrainersEnabledForEverybody()` | L849-L855 |
| `getLevelForCommand(command)` | L859-L868 |
| `getPlayerAdminLevel(client)` | L872-L884 |
| `isLanIP(ip)` | L888-L893 |
