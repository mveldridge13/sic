// Sentry's Metro setup gives each bundle a debug ID, so crash reports can be matched to the
// right source map. Otherwise it is Expo's default config.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
