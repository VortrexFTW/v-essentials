# v-weather
## Provides real world weather

### Instructions
* Put the `v-weather` resource into your server `resources` folder
* Add the `v-weather` resource to your server config and start the server
* Edit the `config.json` file in the `v-weather` resource folder to set your OpenWeatherMap API key and location
* Start your server (or start/restart the resource with `/(re)start v-weather` command)

### Config
*Configuration is in JSON format.*
* useRealWorldWeather = (Boolean) whether to use real-world weather data from WeatherAPI
* startWeather = (String) the initial weather to set if not using real-world weather (e.g., "Clear", "Rainy", etc.)
* weatherAPIKey = (String) your WeatherAPI API key
* weatherLocation = (String) the location for which to retrieve weather data
* extraParams = (String) any extra parameters to include in the API request
* updateInterval = (Number) how often to update the weather (in milliseconds)
* mafiaSnowOnStartup = (Boolean) Mafia 1 only. Start with `/snow` on
* mafiaSnowParams = (Object) Mafia 1 only, optional. Replaces the params `/snow` sets (same format as `mafiaWeatherParams`)
* mafiaWeatherParams = (Object) Mafia 1 only. Weather params to apply on startup, e.g. `{ "on": "on", "speed": "2.5", "colourlow": "#FF8080FF" }`
* On Mafia 2 the weather names are Clear, Fog, Rain, Snow (also switches to the winter city) and Night
* commandLevels = (Object) the admin level (`v.admin` data) required for each command

### Mafia 1 Commands
* `/weatherparam <param> <value>` - set a rain/weather-system param for everyone
  * Params: `on` (on/off), `colourlow`/`colourhigh` (hex `#AARRGGBB` or `#RRGGBB`), `speed`, `length`, `width`, `maxdist`, `maxheight`, `dirx`, `diry`, `dirz` (numbers), `maxcount`, `mode` (whole numbers)
* `/weatherparams` - list the params that are currently set
* `/rain [on/off]` - toggle rain (shortcut for `/weatherparam on`)
* `/snow [on/off]` - toggle snow (the rain system with slow, small, white particles). Off puts back the params it replaced and turns rain off. Params that weren't set before keep the snow value until the next map load

Params are re-sent to each player when they join and whenever their map loads. Params that were never set keep the map's own weather.

### Notes
* The `weatherAPIKey` is required for real-world weather. You can get one from [WeatherAPI](https://www.weatherapi.com/).