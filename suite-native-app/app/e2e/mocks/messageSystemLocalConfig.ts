// eslint-disable-next-line local-rules/no-package-deep-imports -- the test-build config mock is not part of the package entry point
import { jws as emptyConfigJws } from '@suite-common/message-system/build-mock/config.v1';
import { launchArguments } from '@suite-native/config';

export const jws: string = launchArguments.messageSystemConfigJws ?? emptyConfigJws;
