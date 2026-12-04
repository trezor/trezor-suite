import { jws as emptyConfigJws } from '@suite-common/message-system/build-mock/config.v1';
import { launchArguments } from '@suite-native/config';

export const jws: string = launchArguments.messageSystemConfigJws ?? emptyConfigJws;
