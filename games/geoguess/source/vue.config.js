module.exports = {
    transpileDependencies: ['vuetify'],
    publicPath:
        process.env.NODE_ENV === 'production'
            ? process.env.VUE_APP_PUBLIC_PATH || '/History-Documents/games/geoguess/dist/'
            : '/',
    outputDir: '../dist',
};
