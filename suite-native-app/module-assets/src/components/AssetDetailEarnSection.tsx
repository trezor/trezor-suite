import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import {
    type AssetTableState,
    selectWalletAssetAvailableAmount,
    selectWalletAssetKey,
    selectWalletAssetStakingAmount,
    selectWalletAssetUnstakingAmount,
} from '@suite-common/assets';
import { isStakeInsideAccountBalance } from '@suite-common/earn-staking';
import { getNetworkType } from '@suite-common/wallet-config';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Divider, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import type { AssetsStackParamList, AssetsStackRoutes } from '@suite-native/navigation';
import { selectIsRegionRestricted } from '@suite-native/regions';

import { AssetDetailCardanoOutdatedStakingBanner } from './AssetDetailCardanoOutdatedStakingBanner';
import { AssetDetailEarnBalanceBar } from './AssetDetailEarnBalanceBar';
import { AssetDetailEarnBalanceRow } from './AssetDetailEarnBalanceRow';
import { AssetDetailEarnStakingRate } from './AssetDetailEarnStakingRate';
import { AssetDetailSectionHeader } from './AssetDetailSectionHeader';
import { useNavigateToEarn } from './useNavigateToEarn';
import { selectShouldShowWalletAssetEarnSection } from '../assetDetailEarnSelectors';

export const AssetDetailEarnSection = () => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const availableAmount = useSelector((state: AssetTableState) =>
        selectWalletAssetAvailableAmount(state, assetKey),
    );
    const stakingAmount = useSelector((state: AssetTableState) =>
        selectWalletAssetStakingAmount(state, assetKey),
    );
    const unstakingAmount = useSelector((state: AssetTableState) =>
        selectWalletAssetUnstakingAmount(state, assetKey),
    );
    const isEarnAvailable = useSelector((state: AssetTableState) =>
        selectShouldShowWalletAssetEarnSection(state, assetKey),
    );
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const navigateToEarn = useNavigateToEarn();

    const hasStakingBalance =
        isPositiveBalance(stakingAmount) || isPositiveBalance(unstakingAmount);

    if (
        availableAmount === undefined ||
        stakingAmount === undefined ||
        !isEarnAvailable ||
        (isRegionRestricted && !hasStakingBalance)
    ) {
        return null;
    }

    // A stake inside the balance (a Cardano delegation) leaves the whole balance spendable, so the
    // rest is unstaked, not the only part available.
    const unstakedType = isStakeInsideAccountBalance(networkSymbol) ? 'unstaked' : 'available';

    return (
        <>
            <Divider />
            <VStack paddingHorizontal="sp20" spacing="sp12">
                <AssetDetailSectionHeader
                    title={<Translation id="moduleAssets.assetDetailScreen.earnSection.title" />}
                    linkLabel={
                        <Translation id="moduleAssets.assetDetailScreen.earnSection.viewAll" />
                    }
                    onPress={navigateToEarn}
                    testID="@assets/asset-detail/earn-view-all-button"
                />

                <AssetDetailEarnBalanceBar assetKey={assetKey} unstakedType={unstakedType} />
                <AssetDetailEarnBalanceRow amount={availableAmount} type={unstakedType} />
                <AssetDetailEarnBalanceRow
                    amount={stakingAmount}
                    type="staked"
                    amountLabel={!isRegionRestricted && <AssetDetailEarnStakingRate />}
                />
                {isPositiveBalance(unstakingAmount) && (
                    <AssetDetailEarnBalanceRow amount={unstakingAmount} type="unstaking" />
                )}
                {!isRegionRestricted && getNetworkType(networkSymbol) === 'cardano' && (
                    <AssetDetailCardanoOutdatedStakingBanner networkSymbol={networkSymbol} />
                )}
            </VStack>
        </>
    );
};
