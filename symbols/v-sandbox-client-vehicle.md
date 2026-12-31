# v-sandbox/client/vehicle.js

- Side: `client` | Lines: 4316
- Top globals: `lastVehicleSpawn` (L9)
- Events: `OnKeyDown` (L2122), `OnKeyUp` (L2127)
- Net handlers: `sb.v.del` (L2151)
- Commands: `/veh` (L87), `/vehicle` (L88), `/car` (L89), `/v` (L90), `/spawncar` (L91), `/spawnveh` (L92), `/addcar` (L93), `/addveh` (L94), `/veh_fix` (L98), `/veh_explode` (L141), `/veh_delete` (L185), `/veh_siren` (L219), `/veh_alarm` (L256), `/veh_upgrade` (L305), `/veh_downgrade` (L352), `/veh_paintjob` (L399), `/veh_heading` (L441), `/veh_pos` (L478), `/veh_lock` (L517), `/veh_engine` (L553), `/veh_light` (L585), `/veh_panel` (L628), `/veh_door` (L671), `/veh_wheel` (L714), `/veh_wheels` (L757) (+74 more)

## Functions

| Function | Lines |
| --- | --- |
| `spawnVehicleCommand(cmdName, params)` | L13-L86 |
| `getVehiclesFromParams(params = "")` | L2005-L2059 |
| `getVehiclesFromParams(params)` | L2063-L2063 |
| `enterVehicle(vehicle, driver)` | L2159-L2161 |
| `getFirstEmptySeat(vehicle)` | L2165-L2171 |
| `createVehicle2(hash, position, sync)` | L2175-L2181 |
| `getVehicleIdsArray(vehicles)` | L2185-L2192 |
| `getVehicleFromId(vehicleId)` | L2196-L2198 |
