import { openModal } from '@suite/modal';
import { type GotoThunkDeps, type GotoThunkState, gotoThunk } from '@suite/router';
import { type StakingRootState, selectIsStakingAccountActive } from '@suite-common/earn-staking';
import { type Account } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';

type OpenTronStakeFlowThunkState = GotoThunkState & StakingRootState;

type OpenTronStakeFlowThunkDeps = GotoThunkDeps;

type OpenTronStakeFlowThunkParams = {
    account: Account;
};

// The first Tron stake opens the intro. An account that staked before skips it, also while
// nothing is frozen any more and its TRX only waits in the unfreeze queue.
export const openTronStakeFlowThunk = createThunk<
    void,
    OpenTronStakeFlowThunkParams,
    { state: OpenTronStakeFlowThunkState; extra: OpenTronStakeFlowThunkDeps }
>('@earn/openTronStakeFlow', ({ account }, { dispatch, getState }) => {
    if (!selectIsStakingAccountActive(getState(), account.key)) {
        dispatch(openModal({ type: 'tron-stake-in-a-nutshell', actionType: 'continue', account }));

        return;
    }

    dispatch(
        gotoThunk({
            routeName: 'earn-tron-stake',
            params: {
                symbol: account.symbol,
                accountIndex: account.index,
                accountType: account.accountType,
            },
        }),
    );
});
