import { useMemo } from 'react';

import { Translation } from '@suite/intl';
import {
    selectDeviceAccountsLoadFailureByNetworkSymbol,
    selectVisibleDeviceAccountsByNetworkSymbol,
} from '@suite-common/wallet-core';
import { isAccountFailed } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AccountsLoadFailedBanner } from '#src/components/wallet/AccountsLoadFailedBanner/AccountsLoadFailedBanner';
import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailFailedAccountsBannerProps = {
    networkSymbol: NetworkSymbol;
};

export const AssetDetailFailedAccountsBanner = ({
    networkSymbol,
}: AssetDetailFailedAccountsBannerProps) => {
    const failure = useSelector(state =>
        selectDeviceAccountsLoadFailureByNetworkSymbol(state, networkSymbol),
    );
    const accounts = useSelector(state =>
        selectVisibleDeviceAccountsByNetworkSymbol(state, networkSymbol),
    );
    const failedAccounts = useMemo(() => accounts.filter(isAccountFailed), [accounts]);

    if (failure === undefined) return null;

    return (
        <AccountsLoadFailedBanner
            title={
                <Translation
                    id={
                        failure === 'some'
                            ? 'TR_ASSET_DETAIL_ACCOUNTS_LOAD_FAILED_PARTIAL_TITLE'
                            : 'TR_ASSET_DETAIL_ACCOUNTS_LOAD_FAILED_TITLE'
                    }
                />
            }
            description={<Translation id="TR_ASSET_DETAIL_ACCOUNTS_LOAD_FAILED_DESCRIPTION" />}
            failedAccounts={failedAccounts}
            data-testid="@asset-detail/failed-accounts"
            retryTestId="@asset-detail/failed-accounts/retry"
        />
    );
};
