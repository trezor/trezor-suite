import { jws as emptyConfigJws } from '@suite-common/message-system/build-mock/config.v1';
import { launchArguments } from '@suite-native/config';

// Swapped in for files/config.v1 by metro.config.js.
export const jws: string = launchArguments.messageSystemConfigJws ?? emptyConfigJws;
