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
import { type DeviceKey } from '@suite-common/suite-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Divider, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import type { AssetsStackParamList, AssetsStackRoutes } from '@suite-native/navigation';

import { AssetDetailEarnBalanceBar } from './AssetDetailEarnBalanceBar';
import { AssetDetailEarnBalanceRow } from './AssetDetailEarnBalanceRow';
import { AssetDetailEarnStakingRate } from './AssetDetailEarnStakingRate';
import { AssetDetailSectionHeader } from './AssetDetailSectionHeader';
import { useNavigateToEarn } from './useNavigateToEarn';
import { selectShouldShowWalletAssetEarnSection } from '../assetDetailEarnSelectors';

type AssetDetailEarnSectionProps = {
    deviceKey: DeviceKey | undefined;
};

export const AssetDetailEarnSection = ({ deviceKey }: AssetDetailEarnSectionProps) => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const availableAmount = useSelector((state: AssetTableState) =>
        selectWalletAssetAvailableAmount(state, assetKey, undefined, deviceKey),
    );
    const stakingAmount = useSelector((state: AssetTableState) =>
        selectWalletAssetStakingAmount(state, assetKey, deviceKey),
    );
    const unstakingAmount = useSelector((state: AssetTableState) =>
        selectWalletAssetUnstakingAmount(state, assetKey, deviceKey),
    );
    const isEarnAvailable = useSelector((state: AssetTableState) =>
        selectShouldShowWalletAssetEarnSection(state, assetKey, deviceKey),
    );
    const navigateToEarn = useNavigateToEarn();

    if (availableAmount === undefined || stakingAmount === undefined || !isEarnAvailable) {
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

                <AssetDetailEarnBalanceBar
                    assetKey={assetKey}
                    deviceKey={deviceKey}
                    unstakedType={unstakedType}
                />
                <AssetDetailEarnBalanceRow amount={availableAmount} type={unstakedType} />
                <AssetDetailEarnBalanceRow
                    amount={stakingAmount}
                    type="staked"
                    amountLabel={<AssetDetailEarnStakingRate />}
                />
                {isPositiveBalance(unstakingAmount) && (
                    <AssetDetailEarnBalanceRow amount={unstakingAmount} type="unstaking" />
                )}
            </VStack>
        </>
    );
};
