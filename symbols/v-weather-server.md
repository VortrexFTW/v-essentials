# v-weather/server.js

- Side: `server` | Lines: 753
- Top globals: `V_GAME_GTA_III` (L13), `V_GAME_GTA_VC` (L14), `V_GAME_GTA_SA` (L15), `V_GAME_GTA_UG` (L16), `V_GAME_GTA_IV` (L17), `V_GAME_GTA_IV_EFLC` (L18), `V_GAME_GTA_V` (L19), `V_GAME_MAFIA_ONE` (L20), `V_GAME_MAFIA_TWO` (L21), `V_GAME_MAFIA_THREE` (L22), `V_GAME_MAFIA_ONE_DE` (L23), `scriptConfig` (L27), `configFileName` (L28), `defaultUseRealWorldWeather` (L31), `defaultWeatherOnStartup` (L32), `defaultWeatherAPIKey` (L33), `defaultWeatherLocation` (L34), `defaultExtraParams` (L35), `defaultUpdateInterval` (L36), `defaultFallingSnowOnStartup` (L37), `defaultGroundSnowOnStartup` (L38), `defaultHeavySnowOnStartup` (L39), `defaultSnowRainbowColours` (L40), `defaultSnowBumpiness` (L41), `defaultMafiaWeatherParams` (L42) (+2 more)
- Events: `OnPlayerJoined` (L358)
- Net handlers: `v.snow` (L370), `v.weather.params` (L377), `v.weather.m2` (L384)
- Commands: `/fallingsnow` (L390), `/groundsnow` (L401), `/forcesnow` (L412), `/heavysnow` (L423), `/confettisnow` (L434), `/snowbumpiness` (L445), `/weatherparam` (L461), `/weatherparams` (L486), `/rain` (L506), `/snow` (L523)

## class `WeatherData` (L59-L66)

| Method | Lines |
| --- | --- |
| `constructor(weatherId, name, data)` | L60-L65 |

## Functions

| Function | Lines |
| --- | --- |
| `updateWeather()` | L288-L330 |
| `forceWeather(weatherData)` | L334-L342 |
| `updateClientMafiaTwoWeather(client)` | L346-L352 |
| `updateClientSnow(client)` | L546-L552 |
| `updateClientMafiaWeather(client)` | L556-L562 |
| `setMafiaWeatherParam(paramId, value)` | L566-L569 |
| `setMafiaSnow(enabled)` | L574-L624 |
| `getMafiaWeatherParamType(nameOrId)` | L628-L631 |
| `parseMafiaWeatherParamValue(paramType, valueString)` | L635-L668 |
| `formatMafiaWeatherParamValue(paramType, value)` | L672-L683 |
| `getMafiaWeatherParamTypeHint(paramType)` | L687-L701 |
| `canUseSnowCommand(command, client)` | L705-L712 |
| `canUseMafiaWeatherCommand(command, client)` | L716-L723 |
| `canUseCommand(command, client)` | L727-L741 |
| `getPlayerAdminLevel(client)` | L745-L751 |
