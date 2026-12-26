# v-audio
## Provides positional audio

### Instructions
* Put the `v-audio` resource into your server `resources` folder
* Add the `v-audio` resource to your server config and start the server
* Start GTAC/MafiaC and connect to your server

### Usage
Add your audio file(s) to a copy of the `v-extracontent` resource and run on your server. Then in any script, attach a `v.audio` data using [`element.setData`](https://wiki.gtaconnected.com/element.setData) using the structure: `[String soundName, Float distance, Bool loop = true]`. Remember to set the sync option in setData to true!

The sound name can also be an `http(s)://` URL to an MP3 or OGG stream. For one-shot sounds (announcements, radio dispatch), use the `v.audio.fx` data key instead with `loop` set to `false`, so it can play on top of whatever `v.audio` sound the element already has (e.g. a car's music radio). Changing the URL on an element restarts the sound, and removing the data stops it.

On a vehicle, two more optional values can be added: `[String soundName, Float distance, Bool loop, Float outsideVolume = 1.0, Float outsideDistance = distance]`. Players who aren't in the vehicle hear it at `outsideVolume` (0.0 to 1.0) of the normal volume, within `outsideDistance`. Useful for muffling a car radio when its windows are up.

### Commands
*This resource does not provide any commands*

### Notes
* This resource will provide positional audio
* The audio volume is based on distance to the element it's attached to
* Can be used with any element type, even attached to players :D
* A content resource that exports `isCustomSoundDownloaded` can stream a sound from a URL while its file is still downloading. v-audio switches to the file, synced for all players, once it has arrived
* **Requires** any instance of a `v-extracontent` resource to serve the files! This will use the first one it finds that has the audio source.