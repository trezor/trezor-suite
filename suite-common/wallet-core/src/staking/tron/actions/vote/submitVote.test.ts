import { captureException, withScope } from '@sentry/core';

import { type AnalyticsDep, type AnalyticsSharedEvents } from '@suite-common/analytics';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type TestCompositionStore, createTestCompositionRoot } from '@suite-common/test-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';
import { createDeferred } from '@trezor/utils';

import { submitTronVoteThunk } from './submitVote';
import { type NotifyEarnTransactionBroadcastThunkState } from '../../../../earn/earnTransactionsThunks';
import { transactionsActions } from '../../../../transactions/transactionsActions';
import {
    type AddFakePendingTronTxThunkState,
    addFakePendingTronTxThunk,
} from '../../../../transactions/transactionsThunks';
import { reportTronVoteTxId } from '../../shared/reportTronVoteTxId';
import { signTronContract } from '../../shared/signTronContract';
import { tronStakeActions } from '../../tronStakingReducer';
import { submitTronClaimThunk } from '../claim/submitClaim';
import { submitTronFreezeThunk } from '../freeze/submitFreeze';
import { submitTronUnstakeThunk } from '../unstake/submitUnstake';
import { submitTronWithdrawThunk } from '../withdraw/submitWithdraw';

jest.mock('@sentry/core', () => ({ captureException: jest.fn(), withScope: jest.fn() }));
jest.mock('@trezor/connect', () => {
    const actual = jest.requireActual('@trezor/connect');

    return {
        ...actual,
        __esModule: true,
        default: {
            ...actual.default,
            tronComposeTransaction: jest.fn(),
        },
    };
});
jest.mock('@trezor/blockchain-core', () => ({
    TrezorBlockchain: { getInfo: jest.fn(), pushTransaction: jest.fn() },
}));
jest.mock('../../shared/reportTronVoteTxId', () => ({ reportTronVoteTxId: jest.fn() }));
jest.mock('../../shared/signTronContract', () => ({ signTronContract: jest.fn() }));

const analytics = mockAnalytics<AnalyticsSharedEvents>();

const ACCOUNT_KEY = 'tron-account' as AccountKey;
const ACCOUNT_ADDRESS = 'TVDGpn4hCSzJ5nkHPLetk8KQBtwaTppnkr';
const REPRESENTATIVE_ADDRESS = 'TN3W4H6rK2ce4vX9YnFQHwKENnHjoxb3m9';
const OTHER_REPRESENTATIVE_ADDRESS = 'TKWJhMU8NAviZ9TN5hroaFQPZ83FNctzz4';
const SIGNED_TXID = 'a'.repeat(64);
const OTHER_TXID = 'b'.repeat(64);
const SERIALIZED_TX = '0a0201';
const FLOW = 'vote' as const;

const trxSymbol = asNetworkSymbol('trx');
const ttrxSymbol = asNetworkSymbol('ttrx');

const withScopeMock = withScope as jest.Mock;
const captureExceptionMock = jest.mocked(captureException);
const reportTronVoteTxIdMock = jest.mocked(reportTronVoteTxId);
const signTronContractMock = jest.mocked(signTronContract);
const tronComposeTransactionMock = TrezorConnect.tronComposeTransaction as jest.Mock;
const pushTransactionMock = TrezorBlockchain.pushTransaction as jest.Mock;
const scope = { setTag: jest.fn(), setExtra: jest.fn(), setLevel: jest.fn() };

const device = {
    path: '1',
    instance: 0,
    state: { staticSessionId: 'session@1:0' },
    useEmptyPassphrase: true,
} as unknown as TrezorDevice;

const buildAccount = (overrides?: Partial<Account>): Account =>
    ({
        key: ACCOUNT_KEY,
        symbol: trxSymbol,
        networkType: 'tron',
        accountType: 'normal',
        descriptor: ACCOUNT_ADDRESS,
        availableBalance: '1000000',
        misc: {
            tronResources: {
                availableFreeBandwidth: 600,
                availableStakedBandwidth: 0,
                stakingInfo: { totalVotingPower: '10' },
            },
        },
        ...overrides,
    }) as unknown as Account;

type SubmitTronTestState = AddFakePendingTronTxThunkState &
    NotifyEarnTransactionBroadcastThunkState;

const initStore = () =>
    createTestCompositionRoot<WithServices<AnalyticsDep>, SubmitTronTestState>({
        services: () => ({ analytics }),
        preloadedState: {
            wallet: {
                blockchain: { [trxSymbol]: { blockHeight: 100 } },
                fees: { [trxSymbol]: { data: { blockTime: 3 } } },
            },
        },
    }).services.store;

const ALLOCATIONS = [{ address: REPRESENTATIVE_ADDRESS, count: 10 }];

const submitVote = (
    store: TestCompositionStore<SubmitTronTestState, WithServices<AnalyticsDep>>,
    flow: 'stake' | 'vote' = FLOW,
    account = buildAccount(),
    requestPushApproval = () => Promise.resolve(true),
) =>
    store.dispatch(
        submitTronVoteThunk({
            account,
            device,
            flow,
            allocations: ALLOCATIONS,
            requestPushApproval,
        }),
    );

const getSubmitFinishedActions = (
    store: TestCompositionStore<SubmitTronTestState, WithServices<AnalyticsDep>>,
) => store.getActions().filter(tronStakeActions.submitFinished.match);

beforeEach(() => {
    jest.clearAllMocks();
    withScopeMock.mockImplementation(callback => callback(scope));
    tronComposeTransactionMock.mockResolvedValue({ success: true, payload: { bandwidth: 300 } });
    signTronContractMock.mockResolvedValue({ serializedTx: SERIALIZED_TX, txid: SIGNED_TXID });
    reportTronVoteTxIdMock.mockResolvedValue(true);
    pushTransactionMock.mockResolvedValue({ success: true, payload: { txid: SIGNED_TXID } });
});

describe('submitTronVoteThunk', () => {
    it('broadcasts only after the signed txid has been reported', async () => {
        const reportRequested = createDeferred();
        const reportResult = createDeferred<boolean>();
        reportTronVoteTxIdMock.mockImplementation(() => {
            reportRequested.resolve();

            return reportResult.promise;
        });
        const store = initStore();

        const submission = submitVote(store);
        await reportRequested.promise;

        expect(reportTronVoteTxIdMock).toHaveBeenCalledWith(SIGNED_TXID);
        expect(pushTransactionMock).not.toHaveBeenCalled();

        reportResult.resolve(true);
        await submission;

        expect(pushTransactionMock).toHaveBeenCalledTimes(1);
        expect(pushTransactionMock).toHaveBeenCalledWith(
            expect.objectContaining({ tx: SERIALIZED_TX, coin: 'trx' }),
        );
        expect(getSubmitFinishedActions(store)).toEqual([
            tronStakeActions.submitFinished({
                accountKey: ACCOUNT_KEY,
                flow: FLOW,
                txid: SIGNED_TXID,
            }),
        ]);
        expect(captureExceptionMock).not.toHaveBeenCalled();
    });

    it.each([
        { flow: 'freeze', parentFlow: 'stake', toast: 'tx-staked' },
        { flow: 'vote', parentFlow: 'stake', toast: 'tx-voted' },
        { flow: 'vote', parentFlow: 'vote', toast: 'tx-voted' },
    ] as const)('reports $flow in the $parentFlow session', async ({ flow, parentFlow, toast }) => {
        const store = initStore();

        if (flow === 'freeze') {
            await store.dispatch(
                submitTronFreezeThunk({
                    account: buildAccount(),
                    device,
                    amount: '1',
                    resourceType: 'energy',
                    requestPushApproval: () => Promise.resolve(true),
                }),
            );
        } else {
            await submitVote(store, parentFlow);
        }

        expect(
            store.getActions().find(transactionsActions.transactionBroadcastStatus.match)?.payload,
        ).toMatchObject({ flow, parentFlow, status: 'success', txid: SIGNED_TXID });
        expect(store.getActions().find(notificationsActions.addToast.match)?.payload).toMatchObject(
            { type: toast, stage: 'pending' },
        );
        expect(getSubmitFinishedActions(store)).toMatchObject([
            { payload: { accountKey: ACCOUNT_KEY, flow: parentFlow, txid: SIGNED_TXID } },
        ]);
    });

    it('does not report until the push is approved and skips both when declined', async () => {
        const approvalRequested = createDeferred();
        const approvalResult = createDeferred<boolean>();
        const store = initStore();

        const submission = submitVote(store, FLOW, buildAccount(), () => {
            approvalRequested.resolve();

            return approvalResult.promise;
        });
        await approvalRequested.promise;

        expect(signTronContractMock).toHaveBeenCalledTimes(1);
        expect(reportTronVoteTxIdMock).not.toHaveBeenCalled();

        approvalResult.resolve(false);
        await submission;

        expect(reportTronVoteTxIdMock).not.toHaveBeenCalled();
        expect(pushTransactionMock).not.toHaveBeenCalled();
        expect(analytics.report).toHaveBeenCalledWith({
            type: 'transaction/cancel',
            payload: {
                txType: 'stake',
                networkSymbol: 'trx',
                stage: 'review',
                flow: 'vote',
                parentFlow: 'vote',
            },
        });
        expect(getSubmitFinishedActions(store)).toEqual([
            tronStakeActions.submitFinished({
                accountKey: ACCOUNT_KEY,
                flow: FLOW,
                error: { kind: 'cancelled' },
            }),
        ]);
    });

    it('does not broadcast when the report fails', async () => {
        reportTronVoteTxIdMock.mockResolvedValue(false);
        const store = initStore();

        await submitVote(store);

        expect(pushTransactionMock).not.toHaveBeenCalled();
        expect(getSubmitFinishedActions(store)).toEqual([
            tronStakeActions.submitFinished({
                accountKey: ACCOUNT_KEY,
                flow: FLOW,
                error: { kind: 'report-failed' },
            }),
        ]);
    });

    it('captures a Sentry event when the broadcast fails after a successful report', async () => {
        pushTransactionMock.mockResolvedValue({
            success: false,
            payload: { error: 'Node rejected the transaction' },
            error: { message: 'Node rejected the transaction' },
        });
        const store = initStore();

        await submitVote(store, 'stake');

        expect(
            store
                .getActions()
                .filter(transactionsActions.transactionBroadcastStatus.match)
                .map(action => action.payload),
        ).toEqual([
            { account: buildAccount(), flow: 'vote', parentFlow: 'stake', status: 'error' },
        ]);
        expect(captureExceptionMock).toHaveBeenCalledTimes(1);
        expect(scope.setTag).toHaveBeenCalledWith(
            'error.code',
            'tron_staking_broadcast_failed_after_report',
        );
        expect(scope.setTag).toHaveBeenCalledWith('error.kind', 'vote');
        expect(scope.setTag).toHaveBeenCalledWith('network.symbol', trxSymbol);
        expect(scope.setExtra.mock.calls).toEqual([
            ['errorMessage', 'Node rejected the transaction'],
        ]);
        expect(getSubmitFinishedActions(store)).toEqual([
            tronStakeActions.submitFinished({
                accountKey: ACCOUNT_KEY,
                flow: 'stake',
                error: { kind: 'broadcast-failed', message: 'Node rejected the transaction' },
            }),
        ]);
    });

    it('refuses to sign, report or broadcast for a Nile account', async () => {
        const store = initStore();

        await submitVote(store, FLOW, buildAccount({ symbol: ttrxSymbol }));

        expect(signTronContractMock).not.toHaveBeenCalled();
        expect(reportTronVoteTxIdMock).not.toHaveBeenCalled();
        expect(pushTransactionMock).not.toHaveBeenCalled();
        expect(store.getActions()).not.toContainEqual(
            tronStakeActions.submitStarted({ accountKey: ACCOUNT_KEY, flow: FLOW }),
        );
        expect(getSubmitFinishedActions(store)).toEqual([
            tronStakeActions.submitFinished({
                accountKey: ACCOUNT_KEY,
                flow: FLOW,
                error: {
                    kind: 'compose-failed',
                    message: 'TRON voting is supported only for TRX mainnet accounts.',
                },
            }),
        ]);
    });

    it('signs a contract carrying one vote entry per allocation and reviews their total', async () => {
        const store = initStore();

        await store.dispatch(
            submitTronVoteThunk({
                account: buildAccount(),
                device,
                flow: FLOW,
                allocations: [
                    { address: REPRESENTATIVE_ADDRESS, count: 16 },
                    { address: OTHER_REPRESENTATIVE_ADDRESS, count: 30 },
                ],
                requestPushApproval: () => Promise.resolve(true),
            }),
        );

        expect(signTronContractMock).toHaveBeenCalledWith(
            expect.objectContaining({
                contract: expect.objectContaining({
                    parameter: {
                        value: expect.objectContaining({
                            votes: [
                                expect.objectContaining({ count: 16 }),
                                expect.objectContaining({ count: 30 }),
                            ],
                        }),
                    },
                }),
            }),
        );

        const storedForms = store
            .getActions()
            .filter(tronStakeActions.storePrecomposedTransaction.match)
            .map(action => action.payload.precomposedForm);
        expect(storedForms).toEqual([
            expect.objectContaining({
                tronStaking: {
                    kind: 'vote',
                    votes: '46',
                    allocations: [
                        { address: REPRESENTATIVE_ADDRESS, votes: '16' },
                        { address: OTHER_REPRESENTATIVE_ADDRESS, votes: '30' },
                    ],
                },
            }),
        ]);
    });

    it('leaves representatives without votes out of the review and the pending transaction', async () => {
        const store = initStore();

        await store.dispatch(
            submitTronVoteThunk({
                account: buildAccount(),
                device,
                flow: FLOW,
                allocations: [
                    { address: REPRESENTATIVE_ADDRESS, count: 16 },
                    { address: OTHER_REPRESENTATIVE_ADDRESS, count: 0 },
                ],
                requestPushApproval: () => Promise.resolve(true),
            }),
        );

        const storedForms = store
            .getActions()
            .filter(tronStakeActions.storePrecomposedTransaction.match)
            .map(action => action.payload.precomposedForm);
        expect(storedForms).toEqual([
            expect.objectContaining({
                tronStaking: {
                    kind: 'vote',
                    votes: '16',
                    allocations: [{ address: REPRESENTATIVE_ADDRESS, votes: '16' }],
                },
            }),
        ]);

        const pendingTransactionArguments = store
            .getActions()
            .filter(addFakePendingTronTxThunk.pending.match)
            .map(action => action.meta.arg);
        expect(pendingTransactionArguments).toEqual([
            expect.objectContaining({
                target: { addresses: [REPRESENTATIVE_ADDRESS], amount: '0' },
                tronSpecific: expect.objectContaining({
                    votes: [{ address: REPRESENTATIVE_ADDRESS, count: '16' }],
                }),
            }),
        ]);
    });

    it('captures a fatal Sentry event when the broadcast txid differs from the signed one', async () => {
        pushTransactionMock.mockResolvedValue({ success: true, payload: { txid: OTHER_TXID } });
        const store = initStore();

        await submitVote(store);

        expect(captureExceptionMock).toHaveBeenCalledTimes(1);
        expect(scope.setLevel).toHaveBeenCalledWith('fatal');
        expect(scope.setTag).toHaveBeenCalledWith(
            'error.code',
            'tron_staking_broadcast_txid_mismatch',
        );
        expect(scope.setTag).toHaveBeenCalledWith('network.symbol', trxSymbol);
        expect(scope.setExtra).not.toHaveBeenCalled();
        expect(getSubmitFinishedActions(store)).toEqual([
            tronStakeActions.submitFinished({
                accountKey: ACCOUNT_KEY,
                flow: FLOW,
                txid: OTHER_TXID,
            }),
        ]);
    });
});

it('finishes a Tron unstake after transaction preparation rejects and permits a retry', async () => {
    const actualSignTronContract = jest.requireActual<{
        signTronContract: typeof signTronContract;
    }>('../../shared/signTronContract').signTronContract;
    const getBlockchainInfo = jest.spyOn(TrezorBlockchain, 'getInfo');
    getBlockchainInfo.mockRejectedValueOnce(new Error('Backend account data'));
    signTronContractMock.mockImplementationOnce(actualSignTronContract);
    const store = initStore();
    const requestPushApproval = jest.fn().mockResolvedValue(false);
    const onSettled = jest.fn();
    const unstake = () =>
        submitTronUnstakeThunk({
            account: buildAccount(),
            device,
            amount: '1',
            resourceType: 'bandwidth',
            requestPushApproval,
            onSettled,
        });

    try {
        await expect(store.dispatch(unstake()).unwrap()).resolves.toBeUndefined();
        expect(getSubmitFinishedActions(store)).toEqual([
            tronStakeActions.submitFinished({
                accountKey: ACCOUNT_KEY,
                flow: 'unstake',
                error: { kind: 'sign-failed' },
            }),
        ]);
        expect(onSettled).toHaveBeenCalledTimes(1);
        expect(requestPushApproval).not.toHaveBeenCalled();
        expect(pushTransactionMock).not.toHaveBeenCalled();

        await expect(store.dispatch(unstake()).unwrap()).resolves.toBeUndefined();
        expect(requestPushApproval).toHaveBeenCalledTimes(1);
    } finally {
        getBlockchainInfo.mockRestore();
    }
});

describe('Tron signing cancellation analytics', () => {
    const submissions = [
        [
            'vote',
            (account = buildAccount()) =>
                submitTronVoteThunk({
                    account,
                    device,
                    flow: FLOW,
                    allocations: ALLOCATIONS,
                    requestPushApproval: jest.fn(),
                }),
        ],
        [
            'stake',
            (account = buildAccount()) =>
                submitTronFreezeThunk({
                    account,
                    device,
                    amount: '1',
                    resourceType: 'energy',
                    requestPushApproval: jest.fn(),
                }),
        ],
        [
            'unstake',
            (account = buildAccount()) =>
                submitTronUnstakeThunk({
                    account,
                    device,
                    amount: '1',
                    resourceType: 'bandwidth',
                    requestPushApproval: jest.fn(),
                }),
        ],
        [
            'claim',
            (account = buildAccount()) =>
                submitTronClaimThunk({
                    account,
                    device,
                    requestPushApproval: jest.fn(),
                }),
        ],
        [
            'withdraw',
            (account = buildAccount()) =>
                submitTronWithdrawThunk({
                    account,
                    device,
                    requestPushApproval: jest.fn(),
                }),
        ],
    ] as const;

    it.each(submissions.filter(([flow]) => flow !== 'stake'))(
        'blocks %s signing when bandwidth cannot be paid',
        async (_, submit) => {
            const account = buildAccount({ availableBalance: '0' });
            if (account.networkType === 'tron' && account.misc.tronResources) {
                account.misc.tronResources.availableFreeBandwidth = 0;
            }
            const store = initStore();

            await store.dispatch(submit(account));

            expect(signTronContractMock).not.toHaveBeenCalled();
            expect(getSubmitFinishedActions(store)).toEqual([
                expect.objectContaining({
                    payload: expect.objectContaining({ error: { kind: 'compose-failed' } }),
                }),
            ]);
        },
    );

    it.each(submissions)('reports a signing cancellation once for %s', async (flow, submit) => {
        signTronContractMock.mockResolvedValue({ error: { kind: 'cancelled' } });
        const store = initStore();

        await store.dispatch(submit());

        expect(signTronContractMock).toHaveBeenCalledTimes(1);
        expect(analytics.report).toHaveBeenCalledTimes(1);
        expect(analytics.report).toHaveBeenCalledWith({
            type: 'transaction/cancel',
            payload: {
                txType: 'stake',
                networkSymbol: 'trx',
                stage: 'signing',
                ...(flow === 'stake' && { flow: 'freeze', parentFlow: 'stake' }),
                ...(flow === 'vote' && { flow: 'vote', parentFlow: 'vote' }),
            },
        });
        expect(pushTransactionMock).not.toHaveBeenCalled();
    });

    it.each(submissions)(
        'does not report cancellation for a %s signing failure',
        async (_, submit) => {
            signTronContractMock.mockResolvedValue({
                error: { kind: 'sign-failed', message: 'disconnected' },
            });
            const store = initStore();

            await store.dispatch(submit());

            expect(signTronContractMock).toHaveBeenCalledTimes(1);
            expect(analytics.report).not.toHaveBeenCalled();
            expect(pushTransactionMock).not.toHaveBeenCalled();
        },
    );
});
