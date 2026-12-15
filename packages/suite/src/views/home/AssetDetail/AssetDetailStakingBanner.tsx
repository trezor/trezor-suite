import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetUnstakedAccounts,
} from '@suite-common/assets';
import { selectStakeableStakingProductDescriptorBySymbol } from '@suite-common/earn-staking';
import { type DeviceKey } from '@suite-common/suite-types';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

import { isStakingBannerAccounts } from '#src/components/wallet/StakingBanner/useStakingBanner';
import { useSelector } from '#src/hooks/suite/useSelector';

import { AssetDetailAccountsStakingBanner } from './AssetDetailAccountsStakingBanner';

const NO_ACCOUNTS: readonly Account[] = [];

type AssetDetailStakingBannerProps = {
    assetKey: WalletAssetKey;
    deviceKey: DeviceKey | undefined;
};

export const AssetDetailStakingBanner = ({
    assetKey,
    deviceKey,
}: AssetDetailStakingBannerProps) => {
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey, deviceKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey, deviceKey),
    );

    // The banner promotes a product the platform can stake into.
    const canStake = useSelector(
        state =>
            networkSymbol !== undefined &&
            contractAddress === undefined &&
            selectStakeableStakingProductDescriptorBySymbol(state, networkSymbol) !== null,
    );

    const accounts = useSelector(state =>
        canStake ? selectWalletAssetUnstakedAccounts(state, assetKey, deviceKey) : NO_ACCOUNTS,
    );

    if (!isStakingBannerAccounts(accounts)) {
        return null;
    }

    return <AssetDetailAccountsStakingBanner accounts={accounts} />;
};
