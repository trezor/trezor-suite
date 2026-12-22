import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type FailedAccount } from '@suite-common/wallet-types';
import { Banner } from '@trezor/components';
import { RepeatIcon } from '@trezor/icons';

import { FailedAccountsErrors, hasOnlyFirmwareErrors } from './FailedAccountsErrors';
import { useAccountsLoadRetry } from './useAccountsLoadRetry';

type AccountsLoadFailedBannerProps = {
    title: ReactNode;
    description: ReactNode;
    failedAccounts: FailedAccount[];
    errorLimit?: number;
    'data-testid'?: string;
    retryTestId?: string;
};

export const AccountsLoadFailedBanner = ({
    title,
    description,
    failedAccounts,
    errorLimit,
    'data-testid': testId,
    retryTestId,
}: AccountsLoadFailedBannerProps) => {
    const { isDeviceDisconnected, isRetryLoading, retry } = useAccountsLoadRetry();
    const advice = isDeviceDisconnected ? (
        <Translation id="TR_ACCOUNTS_LOAD_FAILED_CONNECT_DEVICE" />
    ) : (
        description
    );

    return (
        <Banner
            intent="warning"
            data-testid={testId}
            title={title}
            description={
                <>
                    {!hasOnlyFirmwareErrors(failedAccounts) && advice}
                    <FailedAccountsErrors accounts={failedAccounts} limit={errorLimit} />
                </>
            }
            rightContent={
                <Banner.Button
                    iconLeft={RepeatIcon}
                    isDisabled={isDeviceDisconnected}
                    isLoading={isRetryLoading}
                    onClick={retry}
                    data-testid={retryTestId}
                >
                    <Translation id="TR_RETRY" />
                </Banner.Button>
            }
        />
    );
};
