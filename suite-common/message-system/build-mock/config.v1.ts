// Loaded by suite-app/desktop-app-renderer/webpack.config.ts when TEST_BUILD=true, and by
// suite-native-app/app/e2e/mocks/messageSystemLocalConfig.ts in mobile E2E builds, replacing
// files/config.v1.ts so test builds do not depend on the signed production config.
export { validJws as jws } from '../src/__fixtures__/messageSystemActions';
