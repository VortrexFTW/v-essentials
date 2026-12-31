# v-extracontent/client.js

- Side: `client` | Lines: 922
- Top globals: `V_GAME_GTA_III` (L13), `V_GAME_GTA_VC` (L14), `V_GAME_GTA_SA` (L15), `V_GAME_GTA_UG` (L16), `V_GAME_GTA_IV` (L17), `V_GAME_GTA_IV_EFLC` (L18), `V_GAME_GTA_V` (L19), `V_GAME_MAFIA_ONE` (L20), `V_GAME_MAFIA_TWO` (L21), `V_GAME_MAFIA_THREE` (L22), `V_GAME_MAFIA_ONE_DE` (L23), `resourceStarted` (L27), `resourceReady` (L28), `resourceInit` (L29), `customWorldGraphicsReady` (L31), `movingGates` (L33), `otherContentResources` (L35), `downloadedGameFiles` (L38), `STREAM_DISTANCE_EXTREME` (L42), `STREAM_DISTANCE_HIGH` (L43), `STREAM_DISTANCE_MEDIUM` (L44), `STREAM_DISTANCE_LOW` (L45), `IMAGE_TYPE_NONE` (L47), `IMAGE_TYPE_PNG` (L48), `IMAGE_TYPE_BMP` (L49)
- Events: `OnDrawHUD` (L388), `OnResourceFileDownloadComplete` (L395), `OnResourceStart` (L546)
- Net handlers: `moveGate` (L434), `moveGateFinished` (L916)
- Exports: `getCustomSound` (L53), `stopCustomSound` (L54), `playCustomSound` (L55), `setCustomSoundVolume` (L56), `setCustomSoundPosition` (L57), `getCustomSoundLength` (L58), `doesCustomSoundExist` (L59), `getCustomImage` (L60), `getCustomFont` (L61), `isCustomContentResource` (L311)

## class `CustomSound` (L65-L73)

| Method | Lines |
| --- | --- |
| `constructor(file, loop = false, volume = 1, lengt...)` | L66-L72 |

## class `CustomImage` (L77-L84)

| Method | Lines |
| --- | --- |
| `constructor(filePath, type, width = -1, height = -1)` | L78-L83 |

## class `CustomDefaultFont` (L88-L95)

| Method | Lines |
| --- | --- |
| `constructor(name, size = 12.0, weight = "Regular")` | L89-L94 |

## class `CustomFont` (L99-L106)

| Method | Lines |
| --- | --- |
| `constructor(filePath, size = 12.0, weight = "Regu...)` | L100-L105 |

## class `RemovedWorldObject` (L110-L116)

| Method | Lines |
| --- | --- |
| `constructor(modelName, x, y, z, radius)` | L111-L115 |

## class `CustomModel` (L120-L125)

| Method | Lines |
| --- | --- |
| `constructor(modelId, filePath)` | L121-L124 |

## class `CustomTexture` (L129-L134)

| Method | Lines |
| --- | --- |
| `constructor(textureName, filePath)` | L130-L133 |

## class `CustomCollision` (L138-L143)

| Method | Lines |
| --- | --- |
| `constructor(objectId, filePath)` | L139-L142 |

## class `CustomWorldGraphicsRendering` (L147-L152)

| Method | Lines |
| --- | --- |
| `constructor(imageName, points)` | L148-L151 |

## class `CustomGameFile` (L157-L162)

| Method | Lines |
| --- | --- |
| `constructor(gameFilePath, customFilePath)` | L158-L161 |

## class `ServerObject` (L166-L188)

## class `ServerObjectGroup` (L192-L213)

## class `ServerGate` (L217-L258)

## class `ServerSyncedGate` (L262-L267)

| Method | Lines |
| --- | --- |
| `constructor(gate1, gate2)` | L263-L266 |

## class `MovingGate` (L271-L293)

## Functions

| Function | Lines |
| --- | --- |
| `initResource()` | L458-L542 |
| `getCustomSound(soundName)` | L565-L597 |
| `doesCustomSoundExist(soundName)` | L601-L607 |
| `getCustomSoundLength(soundName)` | L611-L616 |
| `playCustomSound(soundName)` | L620-L629 |
| `setCustomSoundVolume(soundName, volume = 0.5)` | L633-L640 |
| `setCustomSoundPosition(soundName, position = 0)` | L644-L651 |
| `stopCustomSound(soundName)` | L655-L662 |
| `getCustomImage(imageName)` | L666-L673 |
| `getCustomFont(fontName)` | L677-L684 |
| `loadCustomFont(fontPath, size)` | L688-L697 |
| `renderCustomWorldGraphics()` | L701-L737 |
| `checkMovingGates()` | L741-L762 |
| `createAllServerObjects()` | L766-L833 |
| `degToRad(deg)` | L837-L839 |
| `radToDeg(rad)` | L843-L845 |
| `applyOffsetToVector(position, position2)` | L849-L851 |
| `getOffsetFromVector(position2, position)` | L855-L857 |
| `triggerServerGate(gateName, force = false, open = true)` | L861-L864 |
| `getServerGateByName(gateName)` | L868-L874 |
| `moveServerGate(gateId, open = true, applyToSyncedGates = true)` | L878-L912 |
