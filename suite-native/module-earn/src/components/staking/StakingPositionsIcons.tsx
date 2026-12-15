import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type StakingDeviceRootState,
    selectDeviceStakingSymbols,
} from '@suite-common/earn-staking';
import { TokenIcon } from '@suite-native/icons';

import { EarnPositionsCardIcon, MAX_VISIBLE_POSITION_ICONS } from '../earn/EarnPositionsCardIcon';

export const StakingPositionsIcons = () => {
    const symbols = useSelector((state: StakingDeviceRootState) =>
        selectDeviceStakingSymbols(state, selectSelectedDeviceKey(state)),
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
