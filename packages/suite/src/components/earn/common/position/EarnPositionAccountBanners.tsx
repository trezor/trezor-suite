import { DiscoveryWarning } from '@suite/discovery';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import type { Account } from '@suite-common/wallet-types';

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
// coinjoin, reserve and promotion banners concern accounts or pages that earn does not. Neither do
// the message system's account messages, written for the account's wallet pages: a staking page
// reads the staking context of its network instead, which a message meant for both can list too.
export const EarnPositionAccountBanners = ({ account }: EarnPositionAccountBannersProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDiscoveryRunning = useSelector(state =>
        selectHasRunningDiscovery(state, selectedDeviceKey),
    );

    return (
        <>
            {isDiscoveryRunning && <DiscoveryWarning />}
            <AccountBackendDisconnected account={account} />
            <DeviceUnavailable deviceKey={selectedDeviceKey} />
            <AccountImported account={account} />
            <CardanoLegacyBanner account={account} />
        </>
    );
};
