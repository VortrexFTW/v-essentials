# v-spawn/server.js

- Side: `server` | Lines: 342
- Top globals: `scriptConfig` (L9), `configFileBroken` (L10), `configFileName` (L11), `gameIdentifierStrings` (L15), `defaultSpawns` (L26), `defaultSkins` (L35), `defaultBlockedSkins` (L44)
- Events: `onPlayerDeathEx` (L74), `onPlayerJoined` (L97)
- Net handlers: `OnMapLoaded` (L130)
- Commands: `/addspawn` (L243), `/delspawn` (L280), `/listspawns` (L300), `/respawn` (L311)

## Functions

| Function | Lines |
| --- | --- |
| `getClientFromPed(ped)` | L107-L116 |
| `getSkinName(skinId)` | L120-L126 |
| `loadScriptConfig()` | L143-L165 |
| `saveScriptConfig()` | L169-L184 |
| `fixMissingConfigStuff()` | L188-L239 |
| `spawnPlayerEx(client)` | L326-L340 |
