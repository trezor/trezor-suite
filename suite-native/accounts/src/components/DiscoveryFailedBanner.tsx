import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { selectHasRunningDiscovery, startOrRestartDiscoveryThunk } from '@suite-common/wallet-core';
import { BannerFull } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type DiscoveryFailedBannerProps = {
    title: ReactNode;
    description: ReactNode;
};

export const DiscoveryFailedBanner = ({ title, description }: DiscoveryFailedBannerProps) => {
    const { dispatch } = useServices(injectDispatch);

    const hasRunningDiscovery = useSelector(selectHasRunningDiscovery);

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
