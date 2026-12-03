# GeoGuess

This arcade entry is built from the MIT-licensed [GeoGuess project](https://github.com/GeoGuess/GeoGuess).

## Required configuration

The published build needs a Google Maps JavaScript API key and a Firebase
project with Realtime Database enabled. These values are compiled into the
browser app, so restrict the Google Maps key to the website's HTTP referrers
and never commit a configured env file.

1. Copy `source/.env.dist` to `source/.env.production.local`.
2. Replace the Google Maps and Firebase placeholders with the project's
   browser configuration. Set the Firebase Realtime Database URL explicitly.
3. From the repository root, run:

   ```powershell
   npm ci --prefix games/geoguess/source
   npm run build --prefix games/geoguess/source
   ```

The build is written to `games/geoguess/dist/`, which is the arcade entry.
Without the required settings, the published page displays a configuration
notice instead of attempting to load Maps or Firebase.

Google Maps must have the Maps JavaScript API enabled. Configure Firebase
Realtime Database rules for the desired multiplayer access before enabling
the game for visitors.
