import {
    type StakingDeviceRootState,
    selectDeviceStakingEntriesByWarning,
} from '@suite-common/earn-staking';
import { type DeviceKey } from '@suite-common/suite-types';
import { getNetworkType } from '@suite-common/wallet-config';

// The banner names the ADA rate, so another network's outdated provider does not show it.
export const selectIsCardanoOutdatedStakingBannerShown = (
    state: StakingDeviceRootState,
    deviceKey: DeviceKey | undefined,
): boolean =>
    selectDeviceStakingEntriesByWarning(state, 'outdated-provider', deviceKey).some(
        ({ descriptor }) => getNetworkType(descriptor.networkSymbol) === 'cardano',
    );
