import { events, injectDesktopAnalytics } from '@suite/analytics';
import { gotoThunk } from '@suite/router';
import {
    selectListedWalletAssetAmount,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetAvailableAmount,
    selectWalletAssetStakingAmount,
    selectWalletAssetStakingRatio,
    selectWalletAssetUnstakingAmount,
    selectWalletAssetUnstakingRatio,
} from '@suite-common/assets';
import { selectIsStakingSupportedSymbol, useNetworkStakingRate } from '@suite-common/earn-staking';
import { type DeviceKey } from '@suite-common/suite-types';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { StakingSplitCard } from '#src/components/wallet/assets/StakingSplitCard';
import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailEarnProps = {
    assetKey: WalletAssetKey;
    deviceKey: DeviceKey | undefined;
};

export const AssetDetailEarn = ({ assetKey, deviceKey }: AssetDetailEarnProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey, deviceKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey, deviceKey),
    );
    const amount = useSelector(state => selectListedWalletAssetAmount(state, assetKey, deviceKey));
    const availableAmount = useSelector(state =>
        selectWalletAssetAvailableAmount(state, assetKey, undefined, deviceKey),
    );
    const stakingAmount = useSelector(state =>
        selectWalletAssetStakingAmount(state, assetKey, deviceKey),
    );
    const stakingRatio =
        useSelector(state =>
            selectWalletAssetStakingRatio(state, assetKey, undefined, deviceKey),
        ) ?? 0;
    const unstakingAmount = useSelector(state =>
        selectWalletAssetUnstakingAmount(state, assetKey, deviceKey),
    );
    const unstakingRatio =
        useSelector(state =>
            selectWalletAssetUnstakingRatio(state, assetKey, undefined, deviceKey),
        ) ?? 0;

    const isStakingSupported = useSelector(
        state =>
            networkSymbol !== undefined && selectIsStakingSupportedSymbol(state, networkSymbol),
    );

    // The rate staking pays on the network, Tron's included, as the trade box and Earn show it.
    const stakingRate = useNetworkStakingRate({ networkSymbol: networkSymbol ?? null });

    if (
        networkSymbol === undefined ||
        contractAddress !== undefined ||
        !isStakingSupported ||
        amount === undefined ||
        !isPositiveBalance(amount) ||
        availableAmount === undefined
    ) {
        return null;
    }

    return (
        <StakingSplitCard
            networkSymbol={networkSymbol}
            availableAmount={availableAmount}
            stakingAmount={stakingAmount}
            stakingRatio={stakingRatio}
            stakingRate={stakingRate}
            unstakingAmount={unstakingAmount}
            unstakingRatio={unstakingRatio}
            onViewAll={() => {
                analytics.report({
                    type: events.navigateFlowEvent.name,
                    payload: {
                        action: 'navigate',
                        type: 'earn',
                        from: 'asset',
                        networkSymbol,
                    },
                });
                dispatch(gotoThunk({ routeName: 'suite-earn' }));
            }}
            data-testid="@asset-detail/earn"
        />
    );
};
