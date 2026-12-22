import { type ReactNode } from 'react';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { startOrRestartDiscoveryThunk } from '@suite-common/wallet-core';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { RepeatIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

type AccountsLoadFailedBannerProps = {
    title: ReactNode;
    description: ReactNode;
    'data-testid'?: string;
    retryTestId?: string;
};

export const AccountsLoadFailedBanner = ({
    title,
    description,
    'data-testid': testId,
    retryTestId,
}: AccountsLoadFailedBannerProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { isLocked } = useDevice();

    return (
        <Banner
            intent="warning"
            data-testid={testId}
            title={title}
            description={description}
            rightContent={
                <Banner.Button
                    iconLeft={RepeatIcon}
                    isLoading={isLocked()}
                    onClick={() => dispatch(startOrRestartDiscoveryThunk({ trigger: 'retry' }))}
                    data-testid={retryTestId}
                >
                    <Translation id="TR_RETRY" />
                </Banner.Button>
            }
        />
    );
};
