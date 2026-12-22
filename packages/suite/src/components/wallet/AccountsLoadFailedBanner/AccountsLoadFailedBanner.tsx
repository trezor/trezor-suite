import { type ReactNode } from 'react';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { startOrRestartDiscoveryThunk } from '@suite-common/wallet-core';
import { type FailedAccount } from '@suite-common/wallet-types';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { RepeatIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { FailedAccountsErrors } from './FailedAccountsErrors';

type AccountsLoadFailedBannerProps = {
    title: ReactNode;
    description: ReactNode;
    failedAccounts: FailedAccount[];
    'data-testid'?: string;
    retryTestId?: string;
};

export const AccountsLoadFailedBanner = ({
    title,
    description,
    failedAccounts,
    'data-testid': testId,
    retryTestId,
}: AccountsLoadFailedBannerProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { device, isLocked } = useDevice();
    // discovery asks the device for the account keys, so a retry without it cannot load anything
    const isDeviceDisconnected = !device?.connected;

    return (
        <Banner
            intent="warning"
            data-testid={testId}
            title={title}
            description={
                <>
                    {isDeviceDisconnected ? (
                        <Translation id="TR_ACCOUNTS_LOAD_FAILED_CONNECT_DEVICE" />
                    ) : (
                        description
                    )}
                    <FailedAccountsErrors accounts={failedAccounts} />
                </>
            }
            rightContent={
                <Banner.Button
                    iconLeft={RepeatIcon}
                    isDisabled={isDeviceDisconnected}
                    isLoading={!isDeviceDisconnected && isLocked()}
                    onClick={() => dispatch(startOrRestartDiscoveryThunk({ trigger: 'retry' }))}
                    data-testid={retryTestId}
                >
                    <Translation id="TR_RETRY" />
                </Banner.Button>
            }
        />
    );
};
