# GeoGuess

The arcade entry embeds the official [GeoGuess demo](https://demo.geoguess.games/),
from the MIT-licensed [GeoGuess project](https://github.com/GeoGuess/GeoGuess).
This website does not need its own Google Maps API key or Firebase project;
the hosted demo manages its own configuration.

The demo is hosted by a third party, so its availability, features, and
embedding support are controlled by that host. The entry also links to the
demo directly in case it cannot be loaded in an iframe.

The upstream source is retained in `source/` for reference. Building and
self-hosting that source is separate from the arcade embed and requires your
own Google Maps and Firebase configuration.
