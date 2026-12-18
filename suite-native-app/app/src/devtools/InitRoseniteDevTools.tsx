import { memo, useEffect, useState } from 'react';
import { type MMKV } from 'react-native-mmkv';

import { useMMKVDevTools } from '@rozenite/mmkv-plugin';
import { useNetworkActivityDevTools } from '@rozenite/network-activity-plugin';
import { usePerformanceMonitorDevTools } from '@rozenite/performance-monitor-plugin';
import { useTanStackQueryDevTools } from '@rozenite/tanstack-query-plugin';

import { useQueryClient } from '@suite-common/react-query';
import { injectGetMMKVStorage } from '@suite-native/storage';
import { useServices } from '@trezor/dependency-injection';

type InitRozeniteMMKVPluginInternalProps = {
    mmkvStorage: MMKV;
};

const InitRozeniteMMKVPluginInternal = memo(
    ({ mmkvStorage }: InitRozeniteMMKVPluginInternalProps) => {
        useMMKVDevTools({
            storages: {
                'encrypted-storage': mmkvStorage,
            },
        });

        return null;
    },
);

const InitRozeniteMMKVPlugin = memo(() => {
    const { getMMKVStorage } = useServices(injectGetMMKVStorage);
    const [mmkvStorage, setMMKVStorage] = useState<MMKV | null>(null);

    useEffect(() => {
        getMMKVStorage().then(mmkv => {
            setMMKVStorage(mmkv);
        });
    }, [getMMKVStorage]);

    return mmkvStorage ? <InitRozeniteMMKVPluginInternal mmkvStorage={mmkvStorage} /> : null;
});

const InitRozeniteTanStackQueryPlugin = memo(() => {
    const queryClient = useQueryClient();

    useTanStackQueryDevTools(queryClient);

    return null;
});

export const InitRosenitePlugin = memo(() => {
    usePerformanceMonitorDevTools();
    useNetworkActivityDevTools();

    return (
        <>
            {process.env.EXPO_PUBLIC_IS_ROZENITE_MMKV_DEVTOOLS_ENABLED === 'true' && (
                <InitRozeniteMMKVPlugin />
            )}
            {process.env.EXPO_PUBLIC_IS_ROZENITE_TANSTACK_QUERY_DEVTOOLS_ENABLED !== 'false' && (
                <InitRozeniteTanStackQueryPlugin />
            )}
        </>
    );
});
