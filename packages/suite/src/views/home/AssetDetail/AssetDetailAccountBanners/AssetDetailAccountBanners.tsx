import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetHistoryAccounts,
} from '@suite-common/assets';
import { getNetwork } from '@suite-common/wallet-config';
import { type WalletAssetKey } from '@suite-common/wallet-core';

import { DeviceUnavailable } from '#src/components/wallet/WalletLayout/AccountBanners/DeviceUnavailable';
import { EvmExplanationBanner } from '#src/components/wallet/WalletLayout/AccountBanners/EvmExplanationBanner';
import { SolanaLimitedHistoryBanner } from '#src/components/wallet/WalletLayout/AccountBanners/SolanaLimitedHistoryBanner';
import { StellarLimitedHistoryBanner } from '#src/components/wallet/WalletLayout/AccountBanners/StellarLimitedHistoryBanner';
import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailAccountBannersProps = {
    assetKey: WalletAssetKey;
};

/** The banners of the account page, for the accounts that make up the asset. */
export const AssetDetailAccountBanners = ({ assetKey }: AssetDetailAccountBannersProps) => {
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey),
    );
    // The accounts whose history the page lists, so the banners explain what is on screen.
    const accounts = useSelector(state =>
        networkSymbol === undefined
            ? undefined
            : selectWalletAssetHistoryAccounts(state, networkSymbol, contractAddress),
    );

    if (networkSymbol === undefined || accounts === undefined) {
        return null;
    }

    const isStellar = getNetwork(networkSymbol).networkType === 'stellar';

    return (
        <>
            <DeviceUnavailable />
            <EvmExplanationBanner networkSymbol={networkSymbol} />
            {isStellar && accounts.length > 0 && <StellarLimitedHistoryBanner />}
            <SolanaLimitedHistoryBanner accounts={accounts} />
        </>
    );
};
