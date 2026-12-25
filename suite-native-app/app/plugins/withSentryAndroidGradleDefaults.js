const { withAppBuildGradle } = require('expo/config-plugins');

// The Sentry Android Gradle plugin turns on several features by default that @sentry/react-native
// cannot configure. We use the plugin only to upload R8 mapping files, so switch the rest off:
// - telemetry sends build data to Sentry,
// - the dependencies report adds a task that resolves and bundles the dependency list,
// - runtime optimizations rewrite app bytecode at build time.
// These are property assignments rather than a `sentry {` block, because @sentry/react-native
// adds its own block only when build.gradle does not contain one yet.
const marker = '// @generated withSentryAndroidGradleDefaults';
const sentryDefaults = `
${marker}
sentry.telemetry = false
sentry.includeDependenciesReport = false
sentry.runtimeOptimizations.enabled = false
`;

module.exports = config =>
    withAppBuildGradle(config, config2 => {
        const { contents } = config2.modResults;

        if (!contents.includes(marker)) {
            config2.modResults.contents = `${contents}\n${sentryDefaults}`;
        }

        return config2;
    });
