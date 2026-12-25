import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { Banner } from '@trezor/components';
import { RepeatIcon } from '@trezor/icons';

import { useAccountsLoadRetry } from './useAccountsLoadRetry';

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
    const { isDeviceDisconnected, isRetryLoading, retry } = useAccountsLoadRetry();

    return (
        <Banner
            intent="warning"
            data-testid={testId}
            title={title}
            description={
                isDeviceDisconnected ? (
                    <Translation id="TR_ACCOUNTS_LOAD_FAILED_CONNECT_DEVICE" />
                ) : (
                    description
                )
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
