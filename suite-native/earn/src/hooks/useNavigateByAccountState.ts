import { useStore } from 'react-redux';

import { selectDeviceKeyByStaticSessionId } from '@suite-common/device';
import {
    type StakingAccessRootState,
    type StakingAccountProductRootState,
    selectIsStakingAccountActive,
    selectIsStakingManageableSymbol,
} from '@suite-common/earn-staking';
import { type Account } from '@suite-common/wallet-types';

import { type StakingNavigateFn, navigateByAccountState } from '../utils/navigateByAccountState';

export const useNavigateByAccountState = () => {
    const store = useStore<StakingAccessRootState & StakingAccountProductRootState>();

    return (account: Account, navigate: StakingNavigateFn): boolean => {
        const state = store.getState();

        return navigateByAccountState({
            account,
            isStakingActive: selectIsStakingAccountActive(state, account.key),
            // The firmware of the device of the account decides, as that device signs.
            isStakingManageable: selectIsStakingManageableSymbol(
                state,
                account.symbol,
                selectDeviceKeyByStaticSessionId(state, account.deviceState),
            ),
            navigate,
        });
    };
};
