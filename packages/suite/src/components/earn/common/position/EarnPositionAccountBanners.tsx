import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import type { Account } from '@suite-common/wallet-types';

import { DiscoveryWarning } from '#src/components/wallet/DiscoveryWarning';
import { AccountImported } from '#src/components/wallet/WalletLayout/AccountBanners/AccountImported';
import { AccountBackendDisconnected } from '#src/components/wallet/WalletLayout/AccountBanners/BackendDisconnected';
import { CardanoLegacyBanner } from '#src/components/wallet/WalletLayout/AccountBanners/CardanoLegacyBanner';
import { DeviceUnavailable } from '#src/components/wallet/WalletLayout/AccountBanners/DeviceUnavailable';
import { useSelector } from '#src/hooks/suite/useSelector';

type EarnPositionAccountBannersProps = {
    account: Account;
};

// The account banners of the wallet layout that bear on an earn position page, which names its
// account in the route instead of selecting it: an unfinished discovery may still change the
// position, and a disconnected backend or an unavailable device stops its operations. The
// coinjoin, reserve and promotion banners concern accounts or pages that earn does not.
export const EarnPositionAccountBanners = ({ account }: EarnPositionAccountBannersProps) => {
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);

    return (
        <>
            {isDiscoveryRunning && <DiscoveryWarning />}
            <AccountBackendDisconnected account={account} />
            <DeviceUnavailable />
            <AccountImported account={account} />
            <CardanoLegacyBanner account={account} />
        </>
    );
};
