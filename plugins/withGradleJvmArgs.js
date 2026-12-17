/**
 * Expo config plugin: pre-set JVM memory settings in `android/gradle.properties`
 * so `npx expo prebuild` (even with `--clean`) regenerates the values you want
 * instead of the template default `-Xmx2048m -XX:MaxMetaspaceSize=512m`.
 *
 * Value resolution, first match wins:
 *   1. plugin options passed in app.json (recommended)
 *   2. MYAPP_GRADLE_JVMARGS / MYAPP_GRADLE_WORKERS_MAX environment variables
 *      (handy for CI / EAS without touching app.json)
 *   3. built-in defaults below
 *
 * Usage in app.json "plugins" array (either form):
 *   "./plugins/withGradleJvmArgs.js"
 *   ["./plugins/withGradleJvmArgs.js", { "jvmArgs": "-Xmx6g -XX:MaxMetaspaceSize=2g", "workersMax": "4" }]
 */
const { withGradleProperties } = require("@expo/config-plugins");

const DEFAULTS = {
  // Heap for the Gradle daemon + its Kotlin/Groovy workers.
  jvmArgs: "-Xmx6g -XX:MaxMetaspaceSize=2g -XX:+HeapDumpOnOutOfMemoryError",
  // Optional: cap Gradle worker JVMs so parallel workers do not multiply memory use.
  workersMax: null,
};

function withGradleJvmArgs(config, props = {}) {
  const jvmArgs =
    props.jvmArgs || process.env.MYAPP_GRADLE_JVMARGS || DEFAULTS.jvmArgs;
  const workersMax =
    props.workersMax || process.env.MYAPP_GRADLE_WORKERS_MAX || DEFAULTS.workersMax;

  const wanted = [{ key: "org.gradle.jvmargs", value: jvmArgs }];
  if (workersMax) {
    wanted.push({
      key: "org.gradle.workers.max",
      value: String(workersMax),
    });
  }

  return withGradleProperties(config, (config) => {
    // modResults is the parsed gradle.properties: an array of
    // { type: "property" | "comment" | "empty", key?, value? } entries.
    const properties = config.modResults;

    for (const { key, value } of wanted) {
      const index = properties.findIndex(
        (prop) => prop.type === "property" && prop.key === key,
      );
      if (index >= 0) {
        properties[index] = { type: "property", key, value };
      } else {
        properties.push({ type: "property", key, value });
      }
    }

    return config;
  });
}

module.exports = withGradleJvmArgs;
