# v-translate/server.js

- Side: `server` | Lines: 416
- Top globals: `scriptConfig` (L11), `configFileName` (L12), `defaultEmailAddress` (L15), `defaultLanguageName` (L16), `defaultLanguageId` (L17), `errorMessageColour` (L21), `syntaxMessageColour` (L22), `translateURL` (L27), `translationLanguages` (L33), `countryLanguages` (L173), `cachedTranslations` (L194)
- Events: `OnPlayerJoined` (L198)
- Commands: `/lang` (L289)
- Exports: `translateMessage` (L245), `getLanguageIdFromParams` (L246), `getPlayerLanguage` (L247), `setPlayerLanguage` (L248)

## Functions

| Function | Lines |
| --- | --- |
| `getLanguageIdFromParams(params)` | L269-L285 |
| `getPlayerLanguage(name)` | L312-L323 |
| `setPlayerLanguage(name, languageId)` | L327-L336 |
| `translateMessage(messageText, translateFrom = defaultLanguageI...)` | L341-L388 |
| `runTranslatorTest()` | L402-L408 |
| `ab2str(buf)` | L412-L414 |
