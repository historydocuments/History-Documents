const fs = require('node:fs');
const path = require('node:path');

const gamesDirectory = path.join(__dirname, '..', 'games');
const wordGamesDirectory = path.join(gamesDirectory, 'krillion');
const hasWordGames = fs.existsSync(path.join(wordGamesDirectory, 'noillirk', 'index.html'))
    && fs.existsSync(path.join(wordGamesDirectory, 'krillion', 'package.json'));
const gameFolders = fs.readdirSync(gamesDirectory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) => entry.name !== 'tictactoe-test')
    .filter((entry) => !hasWordGames || entry.name !== 'krillion')
    .filter((entry) => fs.existsSync(path.join(gamesDirectory, entry.name, 'index.html')))
    .map((entry) => entry.name)
    .concat(hasWordGames ? ['krillion/public/noillirk', 'krillion/public/krillion'] : [])
    .sort((first, second) => first.localeCompare(second));

fs.writeFileSync(
    path.join(gamesDirectory, 'games-list.js'),
    `window.GAMES = ${JSON.stringify(gameFolders)};\n`
);