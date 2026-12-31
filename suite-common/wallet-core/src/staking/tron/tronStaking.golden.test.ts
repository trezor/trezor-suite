import { captureException } from '@sentry/core';

import { type AnalyticsDep, type AnalyticsSharedEvents } from '@suite-common/analytics';
import { reportStakingTxIds } from '@suite-common/earn-staking-api';
import type { TrezorDevice } from '@suite-common/suite-types';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    MOCK_TRON_STAKING_GOLDEN_AMOUNTS,
    MOCK_TRON_STAKING_GOLDEN_BACKEND,
    MOCK_TRON_STAKING_GOLDEN_DEVICE,
    MOCK_TRON_STAKING_GOLDEN_FEE_INFO,
    MOCK_TRON_STAKING_GOLDEN_NOW_MS,
    MOCK_TRON_STAKING_GOLDEN_RESOURCE_TYPES,
    MOCK_TRON_STAKING_GOLDEN_RESPONSES,
    MOCK_TRON_STAKING_GOLDEN_VOTES,
    type TronStakingGoldenCall,
    type TronStakingGoldenOperation,
    type TronStakingGoldenRecording,
    createTronStakingGoldenRecorder,
    mockTronStakingGoldenAccount,
    mockTronStakingGoldenPayloads,
    toTronStakingGoldenPendingTransaction,
} from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { submitTronClaimThunk } from './actions/claim/submitClaim';
import { submitTronFreezeThunk } from './actions/freeze/submitFreeze';
import { submitTronUnstakeThunk } from './actions/unstake/submitUnstake';
import { submitTronVoteThunk } from './actions/vote/submitVote';
import { submitTronWithdrawThunk } from './actions/withdraw/submitWithdraw';
import { tronStakeActions } from './tronStakingReducer';
import { type TronFlow } from './tronStakingTypes';
import { type NotifyEarnTransactionBroadcastThunkState } from '../../earn/earnTransactionsThunks';
import { transactionsActions } from '../../transactions/transactionsActions';
import { type AddFakePendingTronTxThunkState } from '../../transactions/transactionsThunks';

// The desktop write path of the Tron native product, recorded as the oracle of the Tron kit: what
// each submit thunk asks Connect to compose on the dummy block and on the real block, what it asks
// the device to sign, what the vote reports to the Earn API before the push, what it pushes, and
// the placeholder it adds, on the P0.1 scenario accounts. Removed with the legacy thunks; the
// recordings stay in the fixture.
jest.mock('@sentry/core', () => ({ captureException: jest.fn(), withScope: jest.fn() }));
jest.mock('@trezor/connect', () => {
    const actual = jest.requireActual('@trezor/connect');

    return {
        ...actual,
        __esModule: true,
        default: {
            ...actual.default,
            tronComposeTransaction: jest.fn(),
            tronSignTransaction: jest.fn(),
        },
    };
});
jest.mock('@trezor/blockchain-core', () => ({
    TrezorBlockchain: { getInfo: jest.fn(), pushTransaction: jest.fn() },
}));
jest.mock('@suite-common/earn-staking-api', () => ({
    ...jest.requireActual('@suite-common/earn-staking-api'),
    reportStakingTxIds: jest.fn(),
}));

const OPERATIONS: TronStakingGoldenOperation[] = ['freeze', 'vote', 'unstake', 'withdraw', 'claim'];

const FLOW_BY_OPERATION: Record<TronStakingGoldenOperation, TronFlow> = {
    freeze: 'stake',
    vote: 'vote',
    unstake: 'unstake',
    withdraw: 'withdraw',
    claim: 'claim',
};

const trxSymbol = asNetworkSymbol('trx');

const analytics = mockAnalytics<AnalyticsSharedEvents>();

// The legacy submit thunks read the four Connect params of the selected device entry; the
// recordings' device carries those four, so the kit's call compares whole.
const device = MOCK_TRON_STAKING_GOLDEN_DEVICE as unknown as TrezorDevice;

type TronGoldenTestState = AddFakePendingTronTxThunkState &
    NotifyEarnTransactionBroadcastThunkState;

const initStore = () =>
    createTestCompositionRoot<WithServices<AnalyticsDep>, TronGoldenTestState>({
        services: () => ({ analytics }),
        preloadedState: {
            wallet: {
                blockchain: {
                    [trxSymbol]: { blockHeight: MOCK_TRON_STAKING_GOLDEN_BACKEND.blockHeight },
                },
                fees: { [trxSymbol]: { data: MOCK_TRON_STAKING_GOLDEN_FEE_INFO } },
            },
        },
    }).services.store;

// The thunks take the amount in TRX, as the forms spell it; the fixture holds sun.
const toTrx = (sun: string): string => new BigNumber(sun).shiftedBy(-6).toFixed();

const recorder = createTronStakingGoldenRecorder();

const scriptCalls = (operation: TronStakingGoldenOperation) => {
    const composed = MOCK_TRON_STAKING_GOLDEN_RESPONSES.composedTransactions[operation];
    const signed = MOCK_TRON_STAKING_GOLDEN_RESPONSES.signedTransactions[operation];
    const txid = MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids[operation];

    (TrezorConnect.tronComposeTransaction as jest.Mock).mockImplementation(
        recorder.record('tronComposeTransaction', { success: true, payload: composed }),
    );
    (TrezorConnect.tronSignTransaction as jest.Mock).mockImplementation(
        recorder.record('tronSignTransaction', { success: true, payload: signed }),
    );
    (TrezorBlockchain.getInfo as jest.Mock).mockImplementation(
        recorder.record('getInfo', {
            success: true,
            payload: {
                url: MOCK_TRON_STAKING_GOLDEN_BACKEND.url,
                blockHeight: MOCK_TRON_STAKING_GOLDEN_BACKEND.blockHeight,
                blockHash: MOCK_TRON_STAKING_GOLDEN_BACKEND.blockHash,
            },
        }),
    );
    (TrezorBlockchain.pushTransaction as jest.Mock).mockImplementation(
        recorder.record('pushTransaction', { success: true, payload: { txid } }),
    );
    jest.mocked(reportStakingTxIds).mockImplementation(recorder.record('reportStakingTxIds', {}));
};

const submit = (operation: TronStakingGoldenOperation) => {
    const account = mockTronStakingGoldenAccount(operation);
    const amount = toTrx(MOCK_TRON_STAKING_GOLDEN_AMOUNTS[operation]);
    const resourceType = MOCK_TRON_STAKING_GOLDEN_RESOURCE_TYPES[operation] ?? 'bandwidth';
    const requestPushApproval = () => Promise.resolve(true);

    switch (operation) {
        case 'freeze':
            return submitTronFreezeThunk({
                account,
                device,
                amount,
                resourceType,
                requestPushApproval,
            });
        case 'vote':
            return submitTronVoteThunk({
                account,
                device,
                flow: 'vote',
                canSign: () => true,
                allocations: [...MOCK_TRON_STAKING_GOLDEN_VOTES],
                requestPushApproval,
            });
        case 'unstake':
            return submitTronUnstakeThunk({
                account,
                device,
                amount,
                resourceType,
                requestPushApproval,
            });
        case 'withdraw':
            return submitTronWithdrawThunk({ account, device, requestPushApproval });
        case 'claim':
            return submitTronClaimThunk({ account, device, requestPushApproval });
        default:
            throw new Error(`Unknown operation ${String(operation)}`);
    }
};

const byMethod = (
    calls: readonly TronStakingGoldenCall[],
    ...methods: TronStakingGoldenCall['method'][]
) => calls.filter(call => methods.includes(call.method));

const runLegacyDesktopFlow = async (
    operation: TronStakingGoldenOperation,
): Promise<TronStakingGoldenRecording> => {
    const store = initStore();
    const account = mockTronStakingGoldenAccount(operation);

    scriptCalls(operation);

    await store.dispatch(submit(operation)).unwrap();

    const calls = recorder.take();
    // The submit composes once on the dummy block, then the sign reads the block, composes on it
    // and signs, then the vote reports, then the push.
    const [compose, ...afterCompose] = calls;
    const sign = afterCompose.slice(0, 3);
    const report = byMethod(afterCompose.slice(3), 'reportStakingTxIds');
    const push = byMethod(afterCompose.slice(3), 'pushTransaction');

    expect(calls).toEqual([compose, ...sign, ...report, ...push]);

    const [submitFinished] = store
        .getActions()
        .filter(tronStakeActions.submitFinished.match)
        .map(action => action.payload);

    expect(submitFinished).toMatchObject({
        accountKey: account.key,
        flow: FLOW_BY_OPERATION[operation],
        txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids[operation],
    });
    expect(submitFinished).not.toHaveProperty('error');

    const [pendingTransaction] = store
        .getActions()
        .filter(transactionsActions.addTransaction.match)
        .flatMap(action => action.payload.transactions)
        .map(toTronStakingGoldenPendingTransaction);

    return {
        compose: compose === undefined ? [] : [compose],
        sign,
        signedTransaction:
            MOCK_TRON_STAKING_GOLDEN_RESPONSES.signedTransactions[operation].serializedTx,
        report,
        push,
        pendingTransaction,
    };
};

describe('legacy desktop tron staking payloads', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, 'error').mockImplementation(() => {});
        // The withdrawable and the claimable amounts are read against the clock of the P0.1
        // scenarios.
        jest.spyOn(Date, 'now').mockReturnValue(MOCK_TRON_STAKING_GOLDEN_NOW_MS);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each(OPERATIONS)('composes, signs, reports and pushes a %s as recorded', async operation => {
        const recording = await runLegacyDesktopFlow(operation);

        expect(recording).toEqual(mockTronStakingGoldenPayloads[operation]);
        expect(captureException).not.toHaveBeenCalled();
    });
});
