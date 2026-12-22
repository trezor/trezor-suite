import { selectVisibleDeviceAccountsByNetworkSymbol } from '@suite-common/wallet-core';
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
    const failure = useSelector(state => {
        const accounts = selectVisibleDeviceAccountsByNetworkSymbol(state, networkSymbol);
        const failedCount = accounts.filter(isAccountFailed).length;

        if (failedCount === 0) return undefined;

        return failedCount === accounts.length ? 'all' : 'some';
    });

    if (failure === undefined) return null;

    return (
        <AccountsLoadFailedBanner
            isPartial={failure === 'some'}
            data-testid="@asset-detail/failed-accounts"
            retryTestId="@asset-detail/failed-accounts/retry"
        />
    );
};
