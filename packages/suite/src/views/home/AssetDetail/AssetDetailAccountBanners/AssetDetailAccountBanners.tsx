import { useIntl } from 'react-intl';

import { AccountLabelText } from '@suite/account';
import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetFundedAccounts,
    selectWalletAssetHistoryAccounts,
} from '@suite-common/assets';
import { getNetwork } from '@suite-common/wallet-config';
import { type WalletAssetKey } from '@suite-common/wallet-core';

import { AccountImported } from '#src/components/wallet/WalletLayout/AccountBanners/AccountImported';
import { AccountsBackendDisconnected } from '#src/components/wallet/WalletLayout/AccountBanners/AccountsBackendDisconnected';
import {
    CardanoLegacyBanner,
    isCardanoLegacyAccountWithFunds,
} from '#src/components/wallet/WalletLayout/AccountBanners/CardanoLegacyBanner';
import { DeviceUnavailable } from '#src/components/wallet/WalletLayout/AccountBanners/DeviceUnavailable';
import { EvmExplanationBanner } from '#src/components/wallet/WalletLayout/AccountBanners/EvmExplanationBanner';
import { ReserveBanner } from '#src/components/wallet/WalletLayout/AccountBanners/ReserveBanner';
import { SolanaLimitedHistoryBanner } from '#src/components/wallet/WalletLayout/AccountBanners/SolanaLimitedHistoryBanner';
import { StellarLimitedHistoryBanner } from '#src/components/wallet/WalletLayout/AccountBanners/StellarLimitedHistoryBanner';
import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailAccountBannersProps = {
    assetKey: WalletAssetKey;
};

/**
 * The banners of the account page, for the accounts that make up the asset. A banner about one
 * account is titled with that account's name, as the asset may span several, and a banner about
 * the asset as a whole brings its own copy.
 */
export const AssetDetailAccountBanners = ({ assetKey }: AssetDetailAccountBannersProps) => {
    const intl = useIntl();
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
    const fundedAccounts = useSelector(state => selectWalletAssetFundedAccounts(state, assetKey));

    if (networkSymbol === undefined || accounts === undefined) {
        return null;
    }

    const isCoin = contractAddress === undefined;
    // An empty Stellar or XRP account is below the reserve too, but holds nothing of the asset.
    const reserveAccounts = isCoin ? fundedAccounts : [];
    // One notice for the asset, however many watch-only accounts hold it.
    const importedAccount = fundedAccounts.find(account => account.imported);
    // The copy asks to move ADA, so not on the page of a Cardano token.
    const cardanoLegacyAccounts = isCoin
        ? fundedAccounts.filter(isCardanoLegacyAccountWithFunds)
        : [];
    const isStellar = getNetwork(networkSymbol).networkType === 'stellar';

    return (
        <>
            <AccountsBackendDisconnected networkSymbol={networkSymbol} accounts={accounts} />
            <DeviceUnavailable />
            {reserveAccounts.map(account => (
                <ReserveBanner
                    key={account.key}
                    account={account}
                    title={<AccountLabelText account={account} />}
                />
            ))}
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
            <CardanoLegacyBanner
                accounts={cardanoLegacyAccounts}
                description={
                    <Translation
                        id="TR_ASSET_DETAIL_CARDANO_LEGACY_BANNER"
                        values={{
                            count: cardanoLegacyAccounts.length,
                            // Commas in every language: the unit list has no separator in some.
                            accounts: intl.formatList(
                                cardanoLegacyAccounts.map(account => (
                                    <AccountLabelText key={account.key} account={account} />
                                )),
                                { type: 'conjunction', style: 'narrow' },
                            ),
                        }}
                    />
                }
            />
            {isStellar && accounts.length > 0 && <StellarLimitedHistoryBanner />}
            <SolanaLimitedHistoryBanner accounts={accounts} />
        </>
    );
};
