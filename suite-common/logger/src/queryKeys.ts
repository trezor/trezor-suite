import { createQueryKeys } from '@suite-common/react-query';
import type { TrezorDevice } from '@suite-common/suite-types';
import TrezorConnect, { type PROTO } from '@trezor/connect';

export const loggerQueryKeys = createQueryKeys('logger', {
    deviceTelemetry: (devicePaths: readonly TrezorDevice['path'][]) => ({
        queryKey: [devicePaths],
        queryFn: async ({ signal }) => {
            const telemetryEntries: [string, PROTO.Telemetry][] = [];
            for (const path of devicePaths) {
                if (signal.aborted) break;
                const telemetry = await TrezorConnect.telemetryGet({ device: { path } });
                if (telemetry.success) telemetryEntries.push([path, telemetry.payload]);
            }

            return new Map(telemetryEntries);
        },
        staleTime: 60 * 1000,
        /**
         * The log falls back to unenriched devices, so a retry would hold it back through every
         * backoff for an enrichment the reader may not even need.
         */
        retry: false,
    }),
});
