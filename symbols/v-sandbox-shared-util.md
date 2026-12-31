# v-sandbox/shared/util.js

- Side: `shared` | Lines: 6507
- Top globals: `V_GAME_GTA_III` (L13), `V_GAME_GTA_VC` (L14), `V_GAME_GTA_SA` (L15), `V_GAME_GTA_UG` (L16), `V_GAME_GTA_IV` (L17), `V_GAME_GTA_IV_EFLC` (L18), `V_GAME_GTA_V` (L19), `V_GAME_MAFIA_ONE` (L20), `V_GAME_MAFIA_TWO` (L21), `V_GAME_MAFIA_THREE` (L22), `V_GAME_MAFIA_ONE_DE` (L23), `thisGame` (L30), `isServer` (L31)

## class `VehicleType` (L54-L65)

| Method | Lines |
| --- | --- |
| `constructor(model, name, data = {})` | L55-L55 |

## class `SkinType` (L69-L77)

| Method | Lines |
| --- | --- |
| `constructor(model, name, data = {})` | L70-L70 |

## class `WeaponType` (L81-L94)

| Method | Lines |
| --- | --- |
| `constructor(id, name, data = {})` | L82-L82 |

## Functions

| Function | Lines |
| --- | --- |
| `replaceEmojiInString(message)` | L5012-L5017 |
| `makeReadableTime(hour, minute)` | L5021-L5049 |
| `getPosToRightOfPos(pos, angle, distance)` | L5053-L5060 |
| `getPosToLeftOfPos(pos, angle, distance)` | L5064-L5071 |
| `getPosInFrontOfPos(pos, angle, distance)` | L5075-L5089 |
| `getPosBehindPos(pos, angle, distance)` | L5093-L5107 |
| `getPosAbovePos(pos, distance)` | L5111-L5117 |
| `getPosBelowPos(pos, distance)` | L5121-L5127 |
| `getHeadingFromPosToPos(pos1, pos2)` | L5131-L5139 |
| `degToRad(deg)` | L5143-L5145 |
| `radToDeg(rad)` | L5149-L5151 |
| `getAngleInCircleFromCenter(center, total, current)` | L5155-L5168 |
| `getClosestPlayer(pos)` | L5172-L5174 |
| `getClosestVehicle(pos)` | L5178-L5180 |
| `getClosestCivilian(pos)` | L5184-L5188 |
| `vec3ToVec2(pos)` | L5192-L5194 |
| `isParamsInvalid(params)` | L5198-L5212 |
| `getVehicleModelFromParams(params, gameId = thisGame)` | L5216-L5232 |
| `getSkinFromParams(params, gameId = thisGame)` | L5236-L5250 |
| `getWeaponFromParams(params, gameId = thisGame)` | L5254-L5266 |
| `getMissionIdFromParams(params, gameId = thisGame)` | L5270-L5280 |
| `getGarageIdFromParams(params, gameId = thisGame)` | L5284-L5295 |
| `getMissionIdFromName(missionName, gameId = thisGame)` | L5299-L5307 |
| `getVehicleUpgradeIdFromParams(params)` | L5311-L5321 |
| `getVehicleUpgradeIdFromName(params, gameId = thisGame)` | L5325-L5333 |
| `getGarageIdFromName(params, gameId = thisGame)` | L5337-L5345 |
| `isValidGarageId(params, gameId = thisGame)` | L5349-L5355 |
| `doesWordStartWithVowel(word)` | L5359-L5373 |
| `arrayBufferToString(arrayBuffer)` | L5377-L5379 |
| `getGarageNameFromId(garageId, gameId = thisGame)` | L5383-L5385 |
| `getGarageLocationFromId(garageId, gameId = thisGame)` | L5389-L5391 |
| `getLocationPositionFromName(missionId, gameId = thisGame)` | L5395-L5397 |
| `getMissionNameFromId(missionId, gameId = thisGame)` | L5401-L5403 |
| `replaceEmojiInString(message)` | L5407-L5414 |
| `getClientFromName(name)` | L5418-L5420 |
| `getClientFromIndex(index)` | L5424-L5426 |
| `getClientFromPlayer(player)` | L5430-L5432 |
| `getPlayerFromParams(params)` | L5436-L5444 |
| `getClientFromParams(params)` | L5448-L5458 |
| `killDeathRatio(kills, deaths)` | L5462-L5467 |
| `getCardinalDirection(pos1, pos2)` | L5471-L5526 |
| `getTimeDifferenceDisplay(unixTimeOne, unixTimeTwo)` | L5530-L5550 |
| `getVehiclesInRange(position, range)` | L5554-L5556 |
| `getPlayersInRange(position, range)` | L5560-L5562 |
| `getCiviliansInRange(position, range)` | L5566-L5568 |
| `getElementsOfTypeInRange(elementType, position, range)` | L5572-L5574 |
| `isValidObjectModel(modelId, gameId = thisGame)` | L5578-L5581 |
| `is2dPositionOnScreen(pos2d)` | L5585-L5587 |
| `getRandomRGB()` | L5591-L5598 |
| `breakText(text, maxLength)` | L5602-L5616 |
| `getSpeedFromVelocity(vel)` | L5620-L5622 |
| `getRandom(min, max)` | L5626-L5628 |
| `getArrayOfElementId(elements)` | L5632-L5639 |
| `getProperVehiclePossessionText(params = "")` | L5643-L5692 |
| `getProperCivilianPossessionText(params = "")` | L5696-L5743 |
| `getOnOffText(bool)` | L5747-L5749 |
| `getEnableDisableText(bool)` | L5753-L5755 |
| `getWeatherName(weatherId, gameId = thisGame)` | L5759-L5761 |
| `getGenderForSkin(skinId)` | L6301-L6303 |
| `getGenderPossessivePronoun(genderId)` | L6307-L6309 |
| `getGenderObjectivePronoun(genderId)` | L6313-L6315 |
| `getCurrentUnixTimestamp()` | L6503-L6505 |
