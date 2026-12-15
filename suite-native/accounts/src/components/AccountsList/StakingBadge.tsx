import { useSelector } from 'react-redux';

import {
    type StakingDeviceRootState,
    type StakingPositionEntry,
    selectDeviceActiveStakingPositionEntriesBySymbol,
    selectStakingAccountNotice,
} from '@suite-common/earn-staking';
import { hasStakingPositionWarning } from '@suite-common/earn-staking-common';
import { type DeviceKey } from '@suite-common/suite-types';
import { getNetworkType } from '@suite-common/wallet-config';
import { type AccountKey } from '@suite-common/wallet-types';
import { CompoundRoundedIcon } from '@suite-native/atoms';
import { type IconName, type IconSize } from '@suite-native/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type Color } from '@trezor/theme';

import { ExternalPoolBadge } from './ExternalPoolBadge';
import { TronUnassignedVotesBadge } from './TronUnassignedVotesBadge';

type CompoundIcon = {
    name: IconName;
    color?: Color;
    size?: IconSize;
};

const STAKING_ICONS: CompoundIcon[] = [
    { name: 'piggyBank', color: 'contentSecondary', size: 'small' },
];
const STAKING_WARNING_ICONS: CompoundIcon[] = [
    ...STAKING_ICONS,
    { name: 'warning', color: 'contentWarning', size: 'small' },
];

const hasOutdatedProvider = ({ position }: StakingPositionEntry) =>
    hasStakingPositionWarning(position, 'outdated-provider');

type StakingBadgeProps = {
    networkSymbol: NetworkSymbol;
} & (
    | { accountKey: AccountKey; deviceKey?: undefined }
    // Without an account, the badge reflects the staking positions of the whole device.
    | { accountKey?: undefined; deviceKey: DeviceKey | undefined }
);

export const StakingBadge = ({ networkSymbol, accountKey, deviceKey }: StakingBadgeProps) => {
    const notice = useSelector((state: StakingDeviceRootState) =>
        accountKey === undefined ? null : selectStakingAccountNotice(state, accountKey),
    );
    const hasNetworkWarning = useSelector(
        (state: StakingDeviceRootState) =>
            accountKey === undefined &&
            selectDeviceActiveStakingPositionEntriesBySymbol(state, networkSymbol, deviceKey).some(
                hasOutdatedProvider,
            ),
    );
    const hasWarning = hasNetworkWarning || notice?.kind === 'outdated-provider';

    const stakingIcon = (
        <CompoundRoundedIcon
            containerSize={22}
            compoundIcons={hasWarning ? STAKING_WARNING_ICONS : STAKING_ICONS}
        />
    );

    if (hasWarning) return stakingIcon;
    if (notice?.kind === 'external-provider' && getNetworkType(networkSymbol) === 'cardano') {
        return <ExternalPoolBadge shouldShowStakingIcon />;
    }
    if (notice?.kind === 'votes-left') {
        return <TronUnassignedVotesBadge count={notice.count} shouldShowStakingIcon />;
    }

    return stakingIcon;
};
