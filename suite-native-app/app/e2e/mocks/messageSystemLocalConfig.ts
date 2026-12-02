import { jws as emptyConfigJws } from '@suite-common/message-system/build-mock/config.v1';
import { launchArguments } from '@suite-native/config';

// Replaces the bundled message-system config in E2E builds, see metro.config.js.
export const jws: string = launchArguments.messageSystemConfigJws ?? emptyConfigJws;
