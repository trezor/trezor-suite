import { useCallback, useMemo, useState } from 'react';
import { RefreshControl } from 'react-native';

import { syncAllAccountsWithBlockchainThunk } from '@suite-native/blockchain';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { useNativeStyles } from '@trezor/styles-native';

export const useHomeRefreshControl = ({
    isDiscoveredDeviceAccountless,
}: {
    isDiscoveredDeviceAccountless: boolean;
}) => {
    const [isRefreshing, setIsRefreshing] = useState(false);
    const { dispatch } = useServices(injectDispatch);
    const {
        utils: { colors },
    } = useNativeStyles();

    const handleRefresh = useCallback(async () => {
        setIsRefreshing(true);
        try {
            await dispatch(syncAllAccountsWithBlockchainThunk());
        } catch {
            // Do nothing
        }
        setIsRefreshing(false);
    }, [dispatch]);

    const refreshControl = useMemo(() => {
        if (isDiscoveredDeviceAccountless) return undefined;

        return (
            <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                colors={[colors.elementFillBrandBold]}
            />
        );
    }, [isDiscoveredDeviceAccountless, handleRefresh, colors, isRefreshing]);

    return refreshControl;
};
