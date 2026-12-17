/**
 * Expo config plugin: point the release buildType at a real release signingConfig.
 *
 * The keystore lives outside the project, so nothing here depends on a hardcoded
 * machine path. Resolution order for each value (first match wins):
 *   1. plugin options passed in app.json
 *   2. environment variables MYAPP_RELEASE_*
 *   3. properties in <user home>/.gradle/gradle.properties (MYAPP_RELEASE_*)
 *   4. defaults below (your local self-signed keystore)
 *
 * Defaults resolve to:
 *   <user home>/.android/release.keystore, alias "androidrelasealias", password "android"
 *
 * If the keystore file does not exist on the machine doing the build (CI, EAS,
 * a fresh clone), the plugin leaves the template's debug signingConfig untouched
 * and prints a warning - so you still get an unsigned release APK instead of a
 * failure in :app:validateSigningRelease.
 *
 * Usage in app.json "plugins" array (either form):
 *   "./plugins/withReleaseSigning.js"
 *   ["./plugins/withReleaseSigning.js", { "keyAlias": "release-store-alias", ... }]
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { withAppBuildGradle } = require("@expo/config-plugins");

const DEFAULTS = {
  storeFile: path.join(os.homedir(), ".android", "release.keystore"),
  storePassword: "android",
  keyAlias: "androidrelasealias",
  keyPassword: "android",
};

// <user home>/.gradle/gradle.properties is the right place for secrets you do not
// want in app.json (it is read here only at prebuild time).
function readHomeGradleProperties() {
  const file = path.join(os.homedir(), ".gradle", "gradle.properties");
  if (!fs.existsSync(file)) return {};

  const props = {};
  for (const rawLine of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const eq = line.indexOf("=");
    props[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return props;
}

function resolveSigning(props) {
  const fromFile = readHomeGradleProperties();
  const pick = (key) => {
    const envKey = `MYAPP_${key.toUpperCase()}`;
    return (
      props[key] ?? process.env[envKey] ?? fromFile[envKey] ?? DEFAULTS[key]
    );
  };
  return {
    storeFile: String(pick("storeFile")),
    storePassword: String(pick("storePassword")),
    keyAlias: String(pick("keyAlias")),
    keyPassword: String(pick("keyPassword")),
  };
}

// Groovy/Gradle accepts forward slashes on Windows; avoid \-escaping in build.gradle.
function toGroovyPath(absolutePath) {
  return absolutePath.split(path.sep).join("/");
}

function withReleaseSigning(config, props = {}) {
  const signing = resolveSigning(props);

  if (!fs.existsSync(signing.storeFile)) {
    console.warn(
      `[withReleaseSigning] keystore not found at ${signing.storeFile} - ` +
        "leaving the release buildType signed with the debug key. " +
        "Point MYAPP_RELEASE_STORE_FILE (or the plugin option storeFile) at your keystore.",
    );
    return config;
  }

  return withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents;

    // Idempotency: the plugin may run on an already-signed project.
    if (contents.includes("signingConfig signingConfigs.release")) {
      return config;
    }

    const eol = contents.includes("\r\n") ? "\r\n" : "\n";

    // 1. Add a release block as the last entry of signingConfigs { debug {...} }.
    //    The template's only `keyPassword 'android'` is inside the debug block, so
    //    the next `}` after it is the one that closes `debug {`; insert after it.
    const debugPassword = contents.indexOf("keyPassword 'android'");
    const debugCloseBrace =
      debugPassword === -1 ? -1 : contents.indexOf("}", debugPassword);
    if (debugCloseBrace > -1) {
      const lineStart = contents.lastIndexOf("\n", debugCloseBrace) + 1;
      const innerIndent = contents.slice(lineStart, debugCloseBrace).match(/^\s*/)[0];
      const propIndent = `${innerIndent}    `;
      const releaseBlock =
        eol +
        `${innerIndent}release {` +
        eol +
        `${propIndent}storeFile file('${toGroovyPath(signing.storeFile)}')` +
        eol +
        `${propIndent}storePassword '${signing.storePassword}'` +
        eol +
        `${propIndent}keyAlias '${signing.keyAlias}'` +
        eol +
        `${propIndent}keyPassword '${signing.keyPassword}'` +
        eol +
        `${innerIndent}}`;
      const insertAt = debugCloseBrace + 1;
      contents =
        contents.slice(0, insertAt) + releaseBlock + contents.slice(insertAt);
    } else {
      console.warn(
        "[withReleaseSigning] debug signingConfig anchor not found; skipping injection",
      );
    }

    // 2. Point the release buildType at the new signing config.
    const releaseAnchor =
      "// see https://reactnative.dev/docs/signed-apk-android.";
    const anchorIndex = contents.indexOf(releaseAnchor);
    if (anchorIndex !== -1) {
      const target = contents.indexOf("signingConfig signingConfigs.debug", anchorIndex);
      if (target !== -1) {
        contents =
          contents.slice(0, target) +
          "signingConfig signingConfigs.release" +
          contents.slice(target + "signingConfig signingConfigs.debug".length);
      } else {
        console.warn(
          "[withReleaseSigning] release buildType anchor not found; skipping injection",
        );
      }
    } else {
      console.warn(
        "[withReleaseSigning] reactnative.dev signed-apk comment anchor not found; skipping injection",
      );
    }

    config.modResults.contents = contents;
    return config;
  });
}

module.exports = withReleaseSigning;
