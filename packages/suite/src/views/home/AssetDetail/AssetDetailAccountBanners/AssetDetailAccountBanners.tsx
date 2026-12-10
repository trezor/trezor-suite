import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import {
    selectIsWalletAssetHistoryLimited,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetFundedAccounts,
} from '@suite-common/assets';
import { getNetwork } from '@suite-common/wallet-config';
import { type WalletAssetKey } from '@suite-common/wallet-core';

import { AccountImported } from '#src/components/wallet/WalletLayout/AccountBanners/AccountImported';
import { DeviceUnavailable } from '#src/components/wallet/WalletLayout/AccountBanners/DeviceUnavailable';
import { EvmExplanationBanner } from '#src/components/wallet/WalletLayout/AccountBanners/EvmExplanationBanner';
import { SolanaLimitedHistoryBanner } from '#src/components/wallet/WalletLayout/AccountBanners/SolanaLimitedHistoryBanner';
import { StellarLimitedHistoryBanner } from '#src/components/wallet/WalletLayout/AccountBanners/StellarLimitedHistoryBanner';
import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailAccountBannersProps = {
    assetKey: WalletAssetKey;
};

/**
 * The banners of the account page, for the accounts that make up the asset. A banner about the
 * asset as a whole brings its own copy.
 */
export const AssetDetailAccountBanners = ({ assetKey }: AssetDetailAccountBannersProps) => {
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey),
    );
    const isHistoryLimited = useSelector(
        state =>
            networkSymbol !== undefined &&
            selectIsWalletAssetHistoryLimited(state, networkSymbol, contractAddress),
    );
    const fundedAccounts = useSelector(state => selectWalletAssetFundedAccounts(state, assetKey));

    if (networkSymbol === undefined) {
        return null;
    }

    // One notice for the asset, however many watch-only accounts hold it.
    const importedAccount = fundedAccounts.find(account => account.imported);
    const { networkType } = getNetwork(networkSymbol);

    return (
        <>
            <DeviceUnavailable />
            <AccountImported
                account={importedAccount}
                description={
                    <Translation
                        id="TR_ASSET_DETAIL_IMPORTED_ACCOUNT"
                        values={{
                            asset: (
                                <AssetSymbol
                                    networkSymbol={networkSymbol}
                                    contractAddress={contractAddress}
                                    isTruncated
                                />
                            ),
                        }}
                    />
                }
            />
            <EvmExplanationBanner networkSymbol={networkSymbol} />
            {isHistoryLimited && networkType === 'stellar' && <StellarLimitedHistoryBanner />}
            {isHistoryLimited && networkType === 'solana' && <SolanaLimitedHistoryBanner />}
        </>
    );
};
