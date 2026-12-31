# mousecam/client.js

- Side: `client` | Lines: 641
- Top globals: `V_GAME_GTA_III` (L8), `V_GAME_GTA_VC` (L9), `V_GAME_GTA_SA` (L10), `V_GAME_GTA_UG` (L11), `V_GAME_GTA_IV` (L12), `V_GAME_GTA_IV_EFLC` (L13), `V_GAME_GTA_V` (L14), `V_GAME_MAFIA_ONE` (L15), `V_GAME_MAFIA_TWO` (L16), `V_GAME_MAFIA_THREE` (L17), `V_GAME_MAFIA_ONE_DE` (L18)
- Events: `OnProcess` (L435), `OnCameraProcess` (L631)

## Functions

| Function | Lines |
| --- | --- |
| `SetStandardControlsEnabled(bEnabled)` | L34-L44 |
| `GetCurrentPlayerIndex()` | L46-L48 |
| `GetPlayerPed(uiIndex)` | L50-L55 |
| `GetPedVehicle(pPed)` | L57-L59 |
| `GetEntityType(Entity)` | L67-L83 |
| `GetPlaceableMatrix(pPlaceable)` | L85-L90 |
| `GetEntityModel(pEntity)` | L92-L94 |
| `GetModelBoundingSphere(usModel)` | L96-L98 |
| `GetMouseSpeed()` | L100-L106 |
| `GetMouseSensitivity()` | L108-L115 |
| `AreEntityCollisionsEnabled(pEntity)` | L126-L128 |
| `SetEntityCollisionsEnabled(pEntity, bCollisionsEnabled)` | L130-L132 |
| `SetPlaceableMatrix(pPlaceable, mat)` | L170-L176 |
| `GetTickCount(bGTA)` | L181-L183 |
| `easingSinusoidalInOut(t, b, c, d)` | L185-L187 |
| `applyMultiplierTimeStep(m, t)` | L191-L193 |
| `createMultipliedMatrix()` | L242-L246 |
| `createXRotationMatrix(x)` | L248-L252 |
| `createYRotationMatrix(x)` | L254-L258 |
| `createZRotationMatrix(z)` | L260-L264 |
| `createTranslationMatrix(x, y, z)` | L266-L270 |
| `getDotProduct(x, y, z, x2, y2, z2)` | L274-L276 |
| `getCrossProduct(x, y, z, x2, y2, z2)` | L278-L280 |
| `getLength(x, y, z)` | L282-L284 |
| `normalise(x, y, z)` | L286-L292 |
| `createLookAtLHMatrix(eyeX, eyeY, eyeZ, atX, atY, atZ, upX, upY, upZ)` | L294-L324 |
| `getDifferenceBetweenAngles(current, target)` | L326-L329 |
| `getCameraPositionInfo(matrix)` | L338-L340 |
| `startCameraEase()` | L342-L348 |
| `applyCameraEase(matrix)` | L350-L370 |
| `isCameraEasing()` | L372-L374 |
| `getCameraTarget()` | L381-L393 |
| `isRelativeToTarget(target)` | L395-L400 |
| `isClipped(target)` | L402-L407 |
| `ShouldReturnToRestRotation(Target)` | L410-L415 |
| `getCameraRestRotation(target)` | L417-L427 |
| `resetCameraRotation()` | L429-L431 |
| `processReturnToRestRotation()` | L441-L466 |
| `cancelReturnToRestRotation()` | L468-L470 |
| `getCameraOffsetInfo(target)` | L475-L516 |
| `update()` | L518-L629 |
