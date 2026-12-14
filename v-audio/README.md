# v-audio
## Provides positional audio

### Instructions
* Put the `v-audio` resource into your server `resources` folder
* Add the `v-audio` resource to your server config and start the server
* Start GTAC/MafiaC and connect to your server

### Usage
Add your audio file(s) to a copy of the `v-extracontent` resource and run on your server. Then in any script, attach a `v.audio` data using [`element.setData`](https://wiki.gtaconnected.com/element.setData) using the structure: `[String soundName, Float distance, Bool loop = true]`. Remember to set the sync option in setData to true!

The sound name can also be an `http(s)://` URL to an MP3 or OGG stream. For one-shot sounds (announcements, radio dispatch), use the `v.audio.fx` data key instead with `loop` set to `false`, so it can play on top of whatever `v.audio` sound the element already has (e.g. a car's music radio). Changing the URL on an element restarts the sound, and removing the data stops it.

### Commands
*This resource does not provide any commands*

### Notes
* This resource will provide positional audio
* The audio volume is based on distance to the element it's attached to
* Can be used with any element type, even attached to players :D
* **Requires** any instance of a `v-extracontent` resource to serve the files! This will use the first one it finds that has the audio source.