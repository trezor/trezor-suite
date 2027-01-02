import { openModal } from '@suite/modal';
import { type GotoThunkDeps, gotoThunk } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { type StakingPosition } from '@suite-common/earn-staking-common';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { openTronStakeFlowThunk } from './openTronStakeFlowThunk';
import { type MockSuiteState } from '../../../../mocks/mockInitialAppState';
import {
    TRX,
    ZERO_BALANCES,
    amount,
    createEarnStakingTableState,
    mockAccount,
    mockStakedPosition,
    trxProduct,
} from '../../../components/earn/dashboard/staking/earnStakingTableTestState';

const HUNDRED_TRX = '100000000';

const account = mockAccount({
    symbol: TRX,
    descriptor: 'TRX',
    index: 2,
    availableBalance: HUNDRED_TRX,
});

const openStakeFlow = (positions: StakingPosition[]) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        positions: { [account.key]: positions },
    });
    const { services, extra } = createTestCompositionRoot<
        { services: GotoThunkDeps['services'] },
        MockSuiteState
    >({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({ suiteRouterHistory: mockSuiteRouterHistory() }),
    });
    const { actions, dispatch } = createMockDispatch({ getState: services.store.getState, extra });

    dispatch(openTronStakeFlowThunk({ account }));

    return actions;
};

const intro = openModal({ type: 'tron-stake-in-a-nutshell', actionType: 'continue', account });

const goToStakePage = expect.objectContaining({
    type: gotoThunk.pending.type,
    meta: expect.objectContaining({
        arg: {
            routeName: 'earn-tron-stake',
            params: { symbol: TRX, accountIndex: 2, accountType: 'normal' },
        },
    }),
});

describe('openTronStakeFlowThunk', () => {
    it.each([
        ['an account without a position', []],
        [
            'an account with an inactive position',
            [
                mockStakedPosition(trxProduct.id, '0', {
                    status: 'inactive',
                    operations: ['stake'],
                }),
            ],
        ],
    ])('opens the intro, which leads to the consent, for %s', (_name, positions) => {
        const actions = openStakeFlow(positions);

        expect(actions).toContainEqual(intro);
        expect(actions).not.toContainEqual(goToStakePage);
    });

    it.each([
        ['stakes', mockStakedPosition(trxProduct.id, HUNDRED_TRX)],
        [
            'waits for its first stake to confirm',
            mockStakedPosition(trxProduct.id, '0', {
                status: 'activating',
                operations: [],
                pendingTransactions: [{ txid: 'freeze-txid', operation: 'stake' }],
            }),
        ],
        [
            'has only unfrozen TRX left',
            mockStakedPosition(trxProduct.id, '0', {
                status: 'deactivating',
                balances: { ...ZERO_BALANCES, unstaking: amount(HUNDRED_TRX) },
                operations: ['stake'],
            }),
        ],
    ])('goes straight to the stake page for an account that %s', (_name, position) => {
        const actions = openStakeFlow([position]);

        expect(actions).toContainEqual(goToStakePage);
        expect(actions).not.toContainEqual(intro);
    });
});
