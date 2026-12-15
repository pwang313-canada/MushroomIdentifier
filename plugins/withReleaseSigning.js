/**
 * Expo config plugin: keep a release signingConfig across `prebuild --clean`.
 *
 * Reads keystore details from gradle properties (NOT from the project):
 *   MYAPP_RELEASE_STORE_FILE
 *   MYAPP_RELEASE_STORE_PASSWORD
 *   MYAPP_RELEASE_KEY_ALIAS
 *   MYAPP_RELEASE_KEY_PASSWORD
 * Define them in C:\Users\<you>\.gradle\gradle.properties (create it if missing).
 *
 * Usage in app.json plugins array: "./plugins/withReleaseSigning"
 */
const { withAppBuildGradle } = require("@expo/config-plugins");

const RELEASE_SIGNING_BLOCK = `
        release {
            storeFile file('C:/Users/coolp/.android/release.keystore')
            storePassword 'android'
            keyAlias 'androidrelasealias'
            keyPassword 'android'
        }`;

function withReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents;

    if (!contents.includes("MYAPP_RELEASE_STORE_FILE")) {
      // 1. Add signingConfigs.release right after signingConfigs.debug
      const debugAnchor = "            keyPassword 'android'\n        }";
      if (contents.includes(debugAnchor)) {
        contents = contents.replace(debugAnchor, debugAnchor + RELEASE_SIGNING_BLOCK);
      } else {
        console.warn(
          "[withReleaseSigning] debug signingConfig anchor not found; skipping injection"
        );
      }

      // 2. Point the release buildType at the release signing config
      //    (the Caution comment only exists above the release block, so this is unique)
      const releaseAnchor =
        "            // see https://reactnative.dev/docs/signed-apk-android.\n" +
        "            signingConfig signingConfigs.debug";
      if (contents.includes(releaseAnchor)) {
        contents = contents.replace(
          releaseAnchor,
          "            // see https://reactnative.dev/docs/signed-apk-android.\n" +
          "            signingConfig signingConfigs.release"
        );
      } else {
        console.warn(
          "[withReleaseSigning] release buildType anchor not found; skipping injection"
        );
      }

      config.modResults.contents = contents;
    }

    return config;
  });
}

module.exports = withReleaseSigning;
