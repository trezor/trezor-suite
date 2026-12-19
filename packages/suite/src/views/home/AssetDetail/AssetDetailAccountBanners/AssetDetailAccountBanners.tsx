import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import {
    selectIsWalletAssetHistoryLimited,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetHasImportedBalance,
} from '@suite-common/assets';
import { getNetwork } from '@suite-common/wallet-config';
import { type WalletAssetKey } from '@suite-common/wallet-core';

import { AccountImported } from '#src/components/wallet/WalletLayout/AccountBanners/AccountImported';
import { DeviceUnavailable } from '#src/components/wallet/WalletLayout/AccountBanners/DeviceUnavailable';
import { EvmExplanationBanner } from '#src/components/wallet/WalletLayout/AccountBanners/EvmExplanationBanner';
import { SolanaLimitedHistoryBanner } from '#src/components/wallet/WalletLayout/AccountBanners/SolanaLimitedHistoryBanner';
import { StellarLimitedHistoryBanner } from '#src/components/wallet/WalletLayout/AccountBanners/StellarLimitedHistoryBanner';
import { WalletBackendDisconnected } from '#src/components/wallet/WalletLayout/AccountBanners/WalletBackendDisconnected';
import { useSelector } from '#src/hooks/suite/useSelector';

import { AssetDetailCardanoLegacyBanner } from './AssetDetailCardanoLegacyBanner';
import { AssetDetailReserveBanner } from './AssetDetailReserveBanner';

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
    const isHistoryLimited = useSelector(
        state =>
            networkSymbol !== undefined &&
            selectIsWalletAssetHistoryLimited(state, networkSymbol, contractAddress),
    );
    const hasImportedBalance = useSelector(state =>
        selectWalletAssetHasImportedBalance(state, assetKey),
    );

    if (networkSymbol === undefined) {
        return null;
    }

    const { networkType } = getNetwork(networkSymbol);

    return (
        <>
            <WalletBackendDisconnected networkSymbol={networkSymbol} />
            <DeviceUnavailable />
            <AssetDetailReserveBanner assetKey={assetKey} networkSymbol={networkSymbol} />
            <AccountImported
                isImported={hasImportedBalance}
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
            <AssetDetailCardanoLegacyBanner assetKey={assetKey} />
            {isHistoryLimited && networkType === 'stellar' && <StellarLimitedHistoryBanner />}
            {isHistoryLimited && networkType === 'solana' && <SolanaLimitedHistoryBanner />}
        </>
    );
};
