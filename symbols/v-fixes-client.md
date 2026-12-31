# v-fixes/client.js

- Side: `client` | Lines: 1991
- Top globals: `V_GAME_GTA_III` (L12), `V_GAME_GTA_VC` (L13), `V_GAME_GTA_SA` (L14), `V_GAME_GTA_UG` (L15), `V_GAME_GTA_IV` (L16), `V_GAME_GTA_IV_EFLC` (L17), `V_GAME_GTA_V` (L18), `V_GAME_MAFIA_ONE` (L19), `V_GAME_MAFIA_TWO` (L20), `V_GAME_MAFIA_THREE` (L21), `V_GAME_MAFIA_ONE_DE` (L22), `logElementStreamIn` (L52), `sphereCheckInterval` (L53), `waitUntilInterval` (L54), `lastSphereCheck` (L56), `vehicle` (L58), `vehicleSeat` (L59), `sphere` (L60), `dead` (L62), `weapon` (L63), `weaponAmmo` (L64), `busted` (L65), `sniperMode` (L66), `carryCheckEnabled` (L71), `carryCheckInterval` (L72) (+31 more)
- Events: `OnEntityProcess` (L190), `OnPedEnteredVehicle` (L599), `OnPedExitedVehicle` (L606), `OnPedEnteringVehicle` (L613), `OnPedExitingVehicle` (L620), `OnAddIVNetworkEvent` (L639), `OnElementStreamIn` (L649), `OnElementStreamOut` (L1811), `OnMapLoaded` (L1862), `OnPedSpawn` (L1960)
- Net handlers: `v.data` (L1874), `v.sync` (L1890), `v.holsterWeapon` (L1897), `v.veh.repair` (L1919), `v.news` (L1939), `v.interior` (L1948)
- Exports: `syncElementProperties` (L48)

## Functions

| Function | Lines |
| --- | --- |
| `getPedVehicleSeat(ped)` | L627-L634 |
| `getElementDataCategory(element)` | L766-L781 |
| `syncElementProperties(element)` | L785-L813 |
| `applyElementData(element, key, value)` | L817-L908 |
| `applyPedData(ped, key, value)` | L912-L1286 |
| `applyVehicleData(vehicle, key, value)` | L1336-L1753 |
| `setReportedVehicleState(vehicle, key, value)` | L1768-L1772 |
| `reportVehicleStateChanges(vehicle)` | L1774-L1809 |
| `applyObjectData(element, key, value)` | L1825-L1857 |
| `waitUntil(condition, callback)` | L1977-L1989 |
