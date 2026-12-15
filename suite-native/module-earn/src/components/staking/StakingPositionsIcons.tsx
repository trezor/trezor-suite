import { useSelector } from 'react-redux';

import {
    type StakingDeviceRootState,
    selectDeviceStakingSymbols,
} from '@suite-common/earn-staking';
import { type DeviceKey } from '@suite-common/suite-types';
import { TokenIcon } from '@suite-native/icons';

import { EarnPositionsCardIcon, MAX_VISIBLE_POSITION_ICONS } from '../earn/EarnPositionsCardIcon';

type StakingPositionsIconsProps = {
    deviceKey: DeviceKey | undefined;
};

export const StakingPositionsIcons = ({ deviceKey }: StakingPositionsIconsProps) => {
    const symbols = useSelector((state: StakingDeviceRootState) =>
        selectDeviceStakingSymbols(state, deviceKey),
    );

    return (
        <>
            {symbols.slice(0, MAX_VISIBLE_POSITION_ICONS).map((symbol, index) => (
                <EarnPositionsCardIcon key={symbol} index={index}>
                    <TokenIcon
                        networkSymbol={symbol}
                        tokenSymbol={symbol}
                        size="extraSmall"
                        showNetworkIcon
                        wrappedTokenIcon="token"
                    />
                </EarnPositionsCardIcon>
            ))}
        </>
    );
};
