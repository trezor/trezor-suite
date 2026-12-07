import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { useQuery } from '@suite-common/react-query';
import TrezorConnect, { type PROTO } from '@trezor/connect';

import {
    type LogsApplicationInfoRootState,
    type RedactedDevice,
    selectRedactedActionsLog,
    selectRedactedApplicationInfo,
} from '../logsSelectors';
import { type LogsSliceRootState } from '../logsSlice';
import { loggerQueryKeys } from '../queryKeys';
import { type LogsEnvironmentInfo, getEnvironmentInfo, startTime } from '../utils';

export const useCommonApplicationLogs = (hideSensitiveInfo: boolean) => {
    const redactedActionsLog = useSelector((state: LogsSliceRootState) =>
        selectRedactedActionsLog(state, hideSensitiveInfo),
    );
    const redactedApplicationInfo = useSelector((state: LogsApplicationInfoRootState) =>
        selectRedactedApplicationInfo(state, hideSensitiveInfo),
    );

    const [envInfo, setEnvInfo] = useState<LogsEnvironmentInfo | null>(null);
    useEffect(() => {
        (async () => setEnvInfo(await getEnvironmentInfo()))();
    }, []);

    // Enhance devices info with telemetry data (battery temp, etc.)
    // The query caches only telemetry by path; devices are merged on render, so toggling
    // hideSensitiveInfo never reuses devices redacted under the previous setting.
    const devicePaths = [...new Set(redactedApplicationInfo.devices.map(d => d.path))];
    const { data: telemetryByPath, isLoading } = useQuery({
        ...loggerQueryKeys.deviceTelemetry(devicePaths),
        queryFn: async ({ queryKey: [, , paths], signal }) => {
            const telemetryEntries: [string, PROTO.Telemetry][] = [];
            for (const path of paths) {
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
    });
    if (envInfo === null || isLoading) return null;

    return [
        {
            ...envInfo,
            startTime,
            ...redactedApplicationInfo,
            devices: redactedApplicationInfo.devices.map(
                (device): RedactedDevice & { telemetry?: PROTO.Telemetry } => ({
                    ...device,
                    telemetry: telemetryByPath?.get(device.path),
                }),
            ),
        },
        redactedActionsLog,
    ];
};
