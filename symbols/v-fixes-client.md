# v-fixes/client.js

- Side: `client` | Lines: 2102
- Top globals: `V_GAME_GTA_III` (L12), `V_GAME_GTA_VC` (L13), `V_GAME_GTA_SA` (L14), `V_GAME_GTA_UG` (L15), `V_GAME_GTA_IV` (L16), `V_GAME_GTA_IV_EFLC` (L17), `V_GAME_GTA_V` (L18), `V_GAME_MAFIA_ONE` (L19), `V_GAME_MAFIA_TWO` (L20), `V_GAME_MAFIA_THREE` (L21), `V_GAME_MAFIA_ONE_DE` (L22), `logElementStreamIn` (L52), `sphereCheckInterval` (L53), `waitUntilInterval` (L54), `lastSphereCheck` (L56), `vehicle` (L58), `vehicleSeat` (L59), `sphere` (L60), `dead` (L62), `weapon` (L63), `weaponAmmo` (L64), `busted` (L65), `sniperMode` (L66), `carryCheckEnabled` (L71), `carryCheckInterval` (L72) (+35 more)
- Events: `OnEntityProcess` (L198), `OnPedEnteredVehicle` (L607), `OnPedExitedVehicle` (L614), `OnPedEnteringVehicle` (L621), `OnPedExitingVehicle` (L628), `OnAddIVNetworkEvent` (L647), `OnElementStreamIn` (L657), `OnResourceStop` (L1434), `OnElementStreamOut` (L1921), `OnMapLoaded` (L1973), `OnPedSpawn` (L2071)
- Net handlers: `v.data` (L1985), `v.sync` (L2001), `v.holsterWeapon` (L2008), `v.veh.repair` (L2030), `v.news` (L2050), `v.interior` (L2059)
- Exports: `syncElementProperties` (L48)

## Functions

| Function | Lines |
| --- | --- |
| `getPedVehicleSeat(ped)` | L635-L642 |
| `getElementDataCategory(element)` | L775-L790 |
| `syncElementProperties(element)` | L794-L822 |
| `applyElementData(element, key, value)` | L826-L917 |
| `applyPedData(ped, key, value)` | L921-L1300 |
| `isHandItemSupported()` | L1350-L1353 |
| `removeHandItem(pedId)` | L1357-L1371 |
| `applyHandItem(ped, value)` | L1375-L1408 |
| `applyVehicleData(vehicle, key, value)` | L1443-L1863 |
| `setReportedVehicleState(vehicle, key, value)` | L1878-L1882 |
| `reportVehicleStateChanges(vehicle)` | L1884-L1919 |
| `applyObjectData(element, key, value)` | L1936-L1968 |
| `waitUntil(condition, callback)` | L2088-L2100 |
