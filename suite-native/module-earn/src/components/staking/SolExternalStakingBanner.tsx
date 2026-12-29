import { useSelector } from 'react-redux';

import {
    type StakingRootState,
    formatStakingAmount,
    selectStakingPositionEntriesByAccount,
} from '@suite-common/earn-staking';
import { getStakingPositionAmount } from '@suite-common/earn-staking-common';
import { type AccountKey } from '@suite-common/wallet-types';
import { AssetSymbol } from '@suite-native/assets';
import { BannerFull } from '@suite-native/atoms';
import { CryptoToFiatAmountFormatter, ExactCryptoAmountFormatter } from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

type SolExternalStakingBannerProps = {
    accountKey: AccountKey;
    networkSymbol: NetworkSymbol;
};

export const SolExternalStakingBanner = ({
    accountKey,
    networkSymbol,
}: SolExternalStakingBannerProps) => {
    // Stake with other validators is the account's position that counts in no total.
    const externalPositionEntry = useSelector(
        (state: StakingRootState) =>
            selectStakingPositionEntriesByAccount(state, accountKey).find(
                ({ descriptor }) => !descriptor.isCountedInAccountTotals,
            ) ?? null,
    );

    if (externalPositionEntry === null) return null;

    const totalStakedInUnits = formatStakingAmount({
        amount: getStakingPositionAmount(externalPositionEntry.position),
        networkSymbol,
    });

    return (
        <BannerFull
            testID="@staking/outside-staking-card"
            intent="neutral"
            iconName="puzzlePiece"
            title={<Translation id="earn.stakingManagementScreen.outsideStakingBanner.title" />}
            description={
                <Translation
                    id="earn.stakingManagementScreen.outsideStakingBanner.description"
                    values={{
                        amount: (
                            <ExactCryptoAmountFormatter
                                discreetMode="inline"
                                value={totalStakedInUnits}
                                symbol={networkSymbol}
                                withSymbol={false}
                                color="contentPrimary"
                            />
                        ),
                        displaySymbol: (
                            <AssetSymbol networkSymbol={networkSymbol} variant="body-sm" />
                        ),
                        fiatAmount: (
                            <CryptoToFiatAmountFormatter
                                discreetMode="inline"
                                value={totalStakedInUnits}
                                symbol={networkSymbol}
                                variant="body-sm"
                                color="contentSecondary"
                                isBalance
                            />
                        ),
                    }}
                />
            }
        />
    );
};
