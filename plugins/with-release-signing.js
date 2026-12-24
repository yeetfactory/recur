const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * android/ is generated, and its template signs release builds with React Native's public debug
 * key. This signs them with the key named in keystore.properties instead. Without that file, a
 * release build is left unsigned.
 */
const SIGNING = `
        release {
            def keystoreFile = rootProject.file('../keystore.properties')
            if (keystoreFile.exists()) {
                def keystore = new Properties()
                keystoreFile.withInputStream { keystore.load(it) }
                storeFile file(keystore['storeFile'])
                storePassword keystore['storePassword']
                keyAlias keystore['keyAlias']
                keyPassword keystore['keyPassword']
            }
        }`;

const RELEASE_USES_DEBUG_KEY =
  /(buildTypes\s*\{[\s\S]*?\n\s*release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    const gradle = mod.modResults.contents;
    if (!/signingConfigs\s*\{/.test(gradle) || !RELEASE_USES_DEBUG_KEY.test(gradle)) {
      throw new Error('with-release-signing: the Android template changed, so update this plugin.');
    }
    mod.modResults.contents = gradle
      .replace(
        RELEASE_USES_DEBUG_KEY,
        "$1signingConfig rootProject.file('../keystore.properties').exists() ? signingConfigs.release : null"
      )
      .replace(/signingConfigs\s*\{/, (open) => open + SIGNING);
    return mod;
  });
};
