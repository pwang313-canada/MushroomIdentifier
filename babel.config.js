// Babel config (reconstructed 2026-11-03: the archived copy was 0 bytes,
// so Metro could not bundle the app at all).
// babel-preset-expo is provided transitively by the expo package.
// react-native-reanimated/plugin MUST stay last in the list.
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['react-native-reanimated/plugin'],
  };
};
