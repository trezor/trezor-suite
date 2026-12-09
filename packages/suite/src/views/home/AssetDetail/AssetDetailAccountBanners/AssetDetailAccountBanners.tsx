import { AssetSymbol } from '@suite/assets';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetHistoryAccounts,
} from '@suite-common/assets';
import { getNetwork } from '@suite-common/wallet-config';
import { type WalletAssetKey } from '@suite-common/wallet-core';

import { AccountImported } from '#src/components/wallet/WalletLayout/AccountBanners/AccountImported';
import { AccountsBackendDisconnected } from '#src/components/wallet/WalletLayout/AccountBanners/BackendDisconnected';
import { DeviceUnavailable } from '#src/components/wallet/WalletLayout/AccountBanners/DeviceUnavailable';
import { EvmExplanationBanner } from '#src/components/wallet/WalletLayout/AccountBanners/EvmExplanationBanner';
import { ReserveBanner } from '#src/components/wallet/WalletLayout/AccountBanners/ReserveBanner';
import { SolanaLimitedHistoryBanner } from '#src/components/wallet/WalletLayout/AccountBanners/SolanaLimitedHistoryBanner';
import { StellarLimitedHistoryBanner } from '#src/components/wallet/WalletLayout/AccountBanners/StellarLimitedHistoryBanner';
import { useSelector } from '#src/hooks/suite/useSelector';

import { AssetDetailAccountName } from './AssetDetailAccountName';
import { AssetDetailCardanoLegacyBanner } from './AssetDetailCardanoLegacyBanner';
import { isAccountHoldingAsset } from './assetDetailBannerAccounts';

type AssetDetailAccountBannersProps = {
    assetKey: WalletAssetKey;
};

/**
 * The banners of the account page, for the accounts that make up the asset. A banner about one
 * account is titled with that account's name, as the asset may span several.
 */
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

    const isCoin = contractAddress === undefined;
    const holdingAccounts = accounts.filter(account =>
        isAccountHoldingAsset(account, contractAddress),
    );
    // An empty Stellar or XRP account is below the reserve too, but holds nothing of the asset.
    const reserveAccounts = isCoin ? holdingAccounts : [];
    // One notice for the asset, however many watch-only accounts hold it.
    const importedAccount = holdingAccounts.find(account => account.imported);
    const cardanoLegacyAccounts = isCoin
        ? holdingAccounts.filter(
              account => account.networkType === 'cardano' && account.accountType === 'legacy',
          )
        : [];
    const isStellar = getNetwork(networkSymbol).networkType === 'stellar';

    return (
        <>
            <AccountsBackendDisconnected symbol={networkSymbol} accounts={accounts} />
            <DeviceUnavailable />
            {reserveAccounts.map(account => (
                <ReserveBanner
                    key={account.key}
                    account={account}
                    title={<AssetDetailAccountName account={account} />}
                />
            ))}
            <AccountImported
                account={importedAccount}
                asset={
                    <AssetSymbol
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                        isTruncated
                    />
                }
            />
            <EvmExplanationBanner networkSymbol={networkSymbol} />
            {cardanoLegacyAccounts.length > 0 && (
                <AssetDetailCardanoLegacyBanner legacyAccounts={cardanoLegacyAccounts} />
            )}
            {isStellar && accounts.length > 0 && <StellarLimitedHistoryBanner />}
            <SolanaLimitedHistoryBanner accounts={accounts} />
        </>
    );
};
