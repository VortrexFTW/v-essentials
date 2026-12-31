# v-audio/client.js

- Side: `client` | Lines: 404
- Top globals: `V_GAME_GTA_III` (L12), `V_GAME_GTA_VC` (L13), `V_GAME_GTA_SA` (L14), `V_GAME_GTA_UG` (L15), `V_GAME_GTA_IV` (L16), `V_GAME_GTA_IV_EFLC` (L17), `V_GAME_GTA_V` (L18), `V_GAME_MAFIA_ONE` (L19), `V_GAME_MAFIA_TWO` (L20), `V_GAME_MAFIA_THREE` (L21), `V_GAME_MAFIA_ONE_DE` (L22), `audioChannels` (L30), `audioScanInterval` (L32), `audioUpdateInterval` (L33), `audioElements` (L35), `audioVolume` (L37), `startTime` (L38), `extraContentResources` (L39), `errorURL` (L40), `noVolumeWarning` (L41)
- Events: `OnResourceStart` (L85), `OnElementStreamOut` (L125), `OnElementDestroy` (L131)
- Net handlers: `v.audio.startTime` (L197)
- Exports: `setVolume` (L45), `getVolume` (L51)

## Functions

| Function | Lines |
| --- | --- |
| `getLocalPlayerPosition()` | L178-L193 |
| `stopElementAudio(element, channel = "v.audio")` | L203-L210 |
| `setElementAudio(element, url, loop = true, channel = "v.audio")` | L214-L310 |
| `updateAudioSounds(element, channel = "v.audio")` | L314-L376 |
| `isStreamedSoundDownloaded(element, channel)` | L380-L392 |
| `isLocalPlayerOutsideAudioElement(element)` | L396-L402 |
