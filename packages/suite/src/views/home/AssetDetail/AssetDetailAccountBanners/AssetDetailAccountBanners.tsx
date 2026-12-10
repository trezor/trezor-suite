import { useIntl } from 'react-intl';

import { AccountLabelText } from '@suite/account';
import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import {
    selectIsWalletAssetHistoryLimited,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetFundedAccounts,
    selectWalletAssetHasImportedBalance,
} from '@suite-common/assets';
import { getNetwork } from '@suite-common/wallet-config';
import { type WalletAssetKey } from '@suite-common/wallet-core';

import { AccountImported } from '#src/components/wallet/WalletLayout/AccountBanners/AccountImported';
import {
    CardanoLegacyBanner,
    isCardanoLegacyAccountWithFunds,
} from '#src/components/wallet/WalletLayout/AccountBanners/CardanoLegacyBanner';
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
    const intl = useIntl();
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
    const fundedAccounts = useSelector(state => selectWalletAssetFundedAccounts(state, assetKey));

    if (networkSymbol === undefined) {
        return null;
    }

    const isCoin = contractAddress === undefined;
    // The copy asks to move ADA, so not on the page of a Cardano token.
    const cardanoLegacyAccounts = isCoin
        ? fundedAccounts.filter(isCardanoLegacyAccountWithFunds)
        : [];
    const { networkType } = getNetwork(networkSymbol);

    return (
        <>
            <DeviceUnavailable />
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
            {isHistoryLimited && networkType === 'stellar' && <StellarLimitedHistoryBanner />}
            {isHistoryLimited && networkType === 'solana' && <SolanaLimitedHistoryBanner />}
        </>
    );
};
