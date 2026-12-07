import { createQueryKeys } from '@suite-common/react-query';
import type { TrezorDevice } from '@suite-common/suite-types';

export const loggerQueryKeys = createQueryKeys('logger', {
    deviceTelemetry: (devicePaths: readonly TrezorDevice['path'][]) => [devicePaths],
});
