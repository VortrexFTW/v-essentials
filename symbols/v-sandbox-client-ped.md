# v-sandbox/client/ped.js

- Side: `client` | Lines: 3005
- Commands: `/ped` (L112), `/pedline` (L190), `/pedgrid` (L260), `/ped_wander` (L330), `/ped_delete` (L367), `/ped_stay` (L404), `/ped_stamina` (L440), `/ped_enterveh` (L485), `/ped_lookatveh` (L529), `/ped_exitveh` (L573), `/ped_staminadur` (L610), `/ped_torsorot` (L665), `/ped_walkstyle` (L720), `/ped_armour` (L763), `/ped_warpinveh` (L806), `/ped_syncer` (L851), `/ped_health` (L891), `/ped_jump` (L929), `/ped_walkfwd` (L971), `/ped_runfwd` (L1016), `/ped_sprintfwd` (L1056), `/ped_follow` (L1108), `/ped_follow` (L1146), `/ped_defend` (L1184), `/ped_gun` (L1227) (+34 more)

## Functions

| Function | Lines |
| --- | --- |
| `updateCivilianMovement(civilian)` | L22-L93 |
| `updateCivilianScale(civilian)` | L97-L108 |
| `getCiviliansFromParams(params = "")` | L2204-L2250 |
| `getCivilians()` | L2254-L2256 |
| `makeCivilianWander(civilian, wanderPath)` | L2260-L2267 |
| `setCivilianStayInSamePlace(civilian, stayState)` | L2271-L2273 |
| `makeCivilianWalkTo(civilian, position)` | L2277-L2279 |
| `makeCivilianRunTo(civilian, position)` | L2283-L2285 |
| `makeCivilianSprintTo(civilian, position)` | L2289-L2291 |
| `getPedsIdsArray(peds)` | L2295-L2302 |
| `getPedFromId(pedId)` | L2306-L2308 |
