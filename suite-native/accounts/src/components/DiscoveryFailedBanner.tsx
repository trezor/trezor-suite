import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type DiscoveryRootState,
    selectHasRunningDiscovery,
    startOrRestartDiscoveryThunk,
} from '@suite-common/wallet-core';
import { BannerFull } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type DiscoveryFailedBannerProps = {
    deviceKey: DeviceKey | undefined;
    title: ReactNode;
    description: ReactNode;
};

export const DiscoveryFailedBanner = ({
    deviceKey,
    title,
    description,
}: DiscoveryFailedBannerProps) => {
    const { dispatch } = useServices(injectDispatch);

    const hasRunningDiscovery = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );

    return (
        <BannerFull
            intent="warning"
            title={title}
            description={description}
            primaryButtonLabel={
                <Translation id="moduleAccountManagement.discoveryFailedBanner.retryButton" />
            }
            onPressPrimaryButton={() =>
                dispatch(startOrRestartDiscoveryThunk({ trigger: 'retry' }))
            }
            primaryButtonProps={{ isLoading: hasRunningDiscovery }}
        />
    );
};
