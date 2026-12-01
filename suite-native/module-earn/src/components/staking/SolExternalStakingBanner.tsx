import { useSelector } from 'react-redux';

import { selectIsDiscreteModeActive } from '@suite-common/discreet-mode';
import {
    type StakingRootState,
    formatStakingAmount,
    selectStakingPositionEntriesByAccount,
} from '@suite-common/earn-staking';
import { getStakingPositionAmount } from '@suite-common/earn-staking-common';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { type AccountKey } from '@suite-common/wallet-types';
import { AssetSymbol } from '@suite-native/assets';
import { BannerFull, DiscreetPlaceholder } from '@suite-native/atoms';
import { CryptoToFiatAmountFormatter } from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';

type SolExternalStakingBannerProps = {
    accountKey: AccountKey;
    networkSymbol: NetworkSymbol;
};

export const SolExternalStakingBanner = ({
    accountKey,
    networkSymbol,
}: SolExternalStakingBannerProps) => {
    const isDiscreetMode = useSelector(selectIsDiscreteModeActive);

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
                        amount: isDiscreetMode ? <DiscreetPlaceholder /> : totalStakedInUnits,
                        symbol: <AssetSymbol networkSymbol={networkSymbol} variant="body-sm" />,
                        fiat: (
                            <CryptoToFiatAmountFormatter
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
