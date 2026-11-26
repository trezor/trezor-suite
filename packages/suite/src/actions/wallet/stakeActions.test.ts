import { type UnknownAction } from '@reduxjs/toolkit';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import {
    MODAL_CONTEXT_NONE,
    MODAL_CONTEXT_USER,
    modalReducer,
    openModal,
    selectModal,
} from '@suite/modal';
import { deviceInitialState } from '@suite-common/device';
import { mockStakingQueryClient } from '@suite-common/earn-staking/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import { asNetworkSymbol } from '@suite-common/wallet-config';
import {
    getStakeFormsDefaultValues,
    initialWalletSettingsState,
    prepareStakeReducer,
    selectStake,
    selectStakeAccountKey,
    sendFormActions,
    stakeActions,
    stakeInitialState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import {
    type Account,
    type PrecomposedTransactionFinal,
    type StakeFormState,
    asAccountDescriptor,
} from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { asGetter } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { createDeferred } from '@trezor/utils';

import {
    type SignTransactionThunkDeps,
    type SignTransactionThunkState,
    signTransactionThunk,
} from './stakeActions';
import { cancelSigningModalOnDisconnectThunk } from '../suite/cancelSigningModalOnDisconnectThunk';

const mockCardanoSignTransactionThunk = jest.fn();
const mockNotifyEarnTransactionBroadcastThunk = jest.fn();
const mockAddFakePendingCardanoTxThunk = jest.fn();
const mockSyncAccountsWithBlockchainThunk = jest.fn();

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    notifyEarnTransactionBroadcastThunk: (params: unknown) =>
        mockNotifyEarnTransactionBroadcastThunk(params),
    addFakePendingCardanoTxThunk: (params: unknown) => mockAddFakePendingCardanoTxThunk(params),
    syncAccountsWithBlockchainThunk: (symbol: unknown) =>
        mockSyncAccountsWithBlockchainThunk(symbol),
}));

jest.mock('./stake/stakeFormEthereumActions', () => ({
    signTransactionThunk: () => () => Promise.resolve('signed-eth-tx'),
}));

jest.mock('./stake/stakeFormCardanoActions', () => ({
    signTransactionThunk: (params: unknown) => mockCardanoSignTransactionThunk(params),
}));

jest.mock('@trezor/connect', () => {
    const actual = jest.requireActual('@trezor/connect');

    return {
        ...actual,
        __esModule: true,
        default: {
            ...actual.default,
            pushTransaction: jest.fn(),
        },
    };
});

const pushTransactionMock = TrezorBlockchain.pushTransaction as jest.Mock;

const SIGNED_TX = 'signed-cardano-tx';
const TXID = 'pushed-txid';

const account: Account = mockWalletAccount(
    { symbol: asNetworkSymbol('ada'), descriptor: asAccountDescriptor('earnAdaDescriptor') },
    { misc: { staking: { isActive: false } } },
);

const formValues: StakeFormState = {
    ...getStakeFormsDefaultValues({ address: account.descriptor, stakeType: 'stake' }),
    options: ['broadcast'],
    setMaxOutputId: undefined,
};

const transactionInfo: PrecomposedTransactionFinal = {
    type: 'final',
    fee: '174301',
    feePerByte: '44',
    bytes: 300,
    totalSpent: '1174301',
    max: undefined,
    inputs: [],
    outputs: [],
    outputsPermutation: [],
};

const delayBroadcast = () => {
    const started = createDeferred<void>();
    const broadcast = createDeferred<{ success: true; payload: { txid: string } }>();
    pushTransactionMock.mockImplementationOnce(() => {
        started.resolve();

        return broadcast.promise;
    });

    return {
        started: started.promise,
        succeed: () => broadcast.resolve({ success: true, payload: { txid: TXID } }),
    };
};

const createStakeFlow = (stakeAccount = account) => {
    const stakeReducer = prepareStakeReducer(undefined);
    let actions: unknown[] = [];
    let modal = modalReducer(undefined, { type: 'init' });
    let reducedActions = 0;
    const getModal = () => {
        for (; reducedActions < actions.length; reducedActions++) {
            modal = modalReducer(modal, actions[reducedActions] as UnknownAction);
        }

        return modal;
    };

    // The thunks read the stake state they themselves write, so the recorded actions are reduced
    // through the real stake reducer. There is no selected account in this state at all.
    const getState = () =>
        ({
            modal: getModal(),
            device: { ...deviceInitialState, selectedDevice: mockSuiteDevice() },
            messageSystem: messageSystemInitialState,
            wallet: {
                accounts: [stakeAccount],
                settings: initialWalletSettingsState,
                stake: (actions as UnknownAction[]).reduce(stakeReducer, stakeInitialState),
                transactions: transactionsInitialState,
            },
        }) as unknown as SignTransactionThunkState;

    const extra: SignTransactionThunkDeps = {
        services: {
            analytics: mockDesktopAnalytics(),
            queryClient: mockStakingQueryClient(),
            networks: { getAccountSyncInterval: mockGetAccountSyncInterval() },
            getIsWindowVisible: asGetter(() => true),
            getTradedAccountKeys: asGetter(() => []),
        },
    };

    const mockDispatch = createMockDispatch({ getState, extra });
    actions = mockDispatch.actions;

    return { ...mockDispatch, getState, extra };
};

const signStakeTransaction = async (stakeForm = formValues, flow = createStakeFlow()) => {
    await signTransactionThunk({ accountKey: account.key, formValues: stakeForm, transactionInfo })(
        flow.dispatch,
        flow.getState,
        flow.extra,
    );

    return flow;
};

describe('signTransactionThunk', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockCardanoSignTransactionThunk.mockReturnValue(() =>
            Promise.resolve({ serializedTx: SIGNED_TX, poolDelegation: undefined }),
        );
        mockNotifyEarnTransactionBroadcastThunk.mockReturnValue({ type: 'mock/notify' });
        mockAddFakePendingCardanoTxThunk.mockReturnValue({ type: 'mock/addFakePendingTx' });
        mockSyncAccountsWithBlockchainThunk.mockReturnValue({ type: 'mock/sync' });
        pushTransactionMock.mockResolvedValue({ success: true, payload: { txid: TXID } });
    });

    it('clears only the staking review when its device disconnects before push', async () => {
        const ethAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
        const { dispatch, getState, extra, onDispatch, actions } = createStakeFlow(ethAccount);
        const opened = onDispatch((action, resolve) => {
            if (openModal.match(action) && action.payload.type === 'review-transaction') resolve();
        });
        const signing = signTransactionThunk({
            accountKey: ethAccount.key,
            formValues,
            transactionInfo,
        })(dispatch, getState, extra);
        await opened;
        expect(selectStake(getState()).serializedTx?.tx).toBe('signed-eth-tx');

        cancelSigningModalOnDisconnectThunk(mockSuiteDevice().path)(dispatch, () => ({
            modal: (actions as UnknownAction[]).reduce(
                modalReducer,
                modalReducer(undefined, { type: 'init' }),
            ),
        }));
        await signing;

        expect(selectStake(getState()).serializedTx).toBeUndefined();
        expect(selectStakeAccountKey(getState())).toBeUndefined();
        expect(actions).not.toContainEqual(sendFormActions.discardTransaction());
        expect(pushTransactionMock).not.toHaveBeenCalled();
    });

    it('preserves a new dialog when an Ethereum broadcast finishes after disconnect', async () => {
        const ethAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
        const flow = createStakeFlow(ethAccount);
        const opened = flow.onDispatch((action, resolve) => {
            if (openModal.match(action) && action.payload.type === 'review-transaction') resolve();
        });
        const broadcast = delayBroadcast();
        const signing = signTransactionThunk({
            accountKey: ethAccount.key,
            formValues,
            transactionInfo,
        })(flow.dispatch, flow.getState, flow.extra);
        await opened;
        const modal = selectModal(flow.getState());
        if (modal.context !== MODAL_CONTEXT_USER || modal.payload.type !== 'review-transaction')
            throw new Error('Expected a staking review');
        modal.payload.decision.resolve(true);
        await broadcast.started;
        cancelSigningModalOnDisconnectThunk(mockSuiteDevice().path)(flow.dispatch, flow.getState);
        expect(selectModal(flow.getState()).context).toBe(MODAL_CONTEXT_NONE);

        flow.dispatch(openModal({ type: 'add-account', device: mockSuiteDevice() }));
        broadcast.succeed();
        await signing;
        expect(selectModal(flow.getState())).toMatchObject({ payload: { type: 'add-account' } });
    });

    it('preserves the voting choice in a newer Cardano staking form after broadcast', async () => {
        const flow = createStakeFlow();
        flow.dispatch(
            stakeActions.setAccountVotingDelegation({
                accountKey: account.key,
                option: { type: 'current' },
            }),
        );
        const broadcast = delayBroadcast();
        const signing = signTransactionThunk({
            accountKey: account.key,
            formValues,
            transactionInfo,
        })(flow.dispatch, flow.getState, flow.extra);
        await broadcast.started;

        flow.dispatch(openModal({ type: 'stake', account, flow: EarnFlow.Stake }));
        const delegation = { accountKey: account.key, option: { type: 'abstain' as const } };
        flow.dispatch(stakeActions.setAccountVotingDelegation(delegation));
        broadcast.succeed();
        await signing;

        expect(selectModal(flow.getState())).toMatchObject({ payload: { type: 'stake' } });
        expect(selectStake(flow.getState()).votingDelegation).toEqual(delegation);
    });

    it('keeps a dialog opened before Cardano signing completed, even if the broadcast fails', async () => {
        const flow = createStakeFlow();
        const signed = createDeferred<{ serializedTx: string; poolDelegation: undefined }>();
        mockCardanoSignTransactionThunk.mockReturnValueOnce(() => signed.promise);
        pushTransactionMock.mockResolvedValueOnce({
            success: false,
            error: { message: 'Rejected' },
        });
        const signing = signTransactionThunk({
            accountKey: account.key,
            formValues,
            transactionInfo,
        })(flow.dispatch, flow.getState, flow.extra);
        flow.dispatch(openModal({ type: 'add-account', device: mockSuiteDevice() }));
        signed.resolve({ serializedTx: SIGNED_TX, poolDelegation: undefined });
        await signing;
        expect(selectModal(flow.getState())).toMatchObject({ payload: { type: 'add-account' } });
        expect(selectStake(flow.getState()).serializedTx).toBeUndefined();
    });

    it('stores the account the transaction is reviewed for', async () => {
        const { actions } = await signStakeTransaction();

        expect(actions).toContainEqual(
            stakeActions.requestSignTransaction({
                formValues,
                transactionInfo: expect.objectContaining({ type: 'final' }),
                accountKey: account.key,
            }),
        );
    });

    it('signs and pushes with the given account, without a selected account in the wallet', async () => {
        await signStakeTransaction();

        expect(mockCardanoSignTransactionThunk).toHaveBeenCalledWith(
            expect.objectContaining({ account }),
        );
        expect(pushTransactionMock).toHaveBeenCalledWith({
            tx: SIGNED_TX,
            coin: 'ada',
            identity: undefined,
            disableAlternativeRPC: false,
        });
        expect(mockNotifyEarnTransactionBroadcastThunk).toHaveBeenCalledWith(
            expect.objectContaining({ account, txid: TXID, flow: 'stake' }),
        );
    });

    it('clears the completed review and its Cardano voting choice after broadcast', async () => {
        const flow = createStakeFlow();
        flow.dispatch(
            stakeActions.setAccountVotingDelegation({
                accountKey: account.key,
                option: { type: 'abstain' },
            }),
        );
        const { getState } = await signStakeTransaction(formValues, flow);

        expect(selectStake(getState()).votingDelegation).toBeUndefined();

        expect(selectStakeAccountKey(getState())).toBeUndefined();
        expect(selectStake(getState()).precomposedTx).toBeUndefined();
    });

    it('forgets the review account when signing is cancelled on the device', async () => {
        mockCardanoSignTransactionThunk.mockReturnValue(() =>
            Promise.resolve({ success: false, error: { message: 'Failure_ActionCancelled' } }),
        );

        const { getState } = await signStakeTransaction();

        expect(pushTransactionMock).not.toHaveBeenCalled();
        expect(selectStakeAccountKey(getState())).toBeUndefined();
        expect(selectStake(getState()).precomposedTx).toBeUndefined();
    });

    it('keeps the review account for a retry when signing times out', async () => {
        mockCardanoSignTransactionThunk.mockReturnValue(() =>
            Promise.resolve({ success: false, error: { message: 'tx-timeout' } }),
        );

        const { getState } = await signStakeTransaction();

        expect(pushTransactionMock).not.toHaveBeenCalled();
        expect(selectStakeAccountKey(getState())).toBe(account.key);
    });

    it('reopens unstake for the same account after signing is cancelled', async () => {
        mockCardanoSignTransactionThunk.mockReturnValue(() =>
            Promise.resolve({ success: false, error: { message: 'Failure_ActionCancelled' } }),
        );

        const { actions } = await signStakeTransaction({ ...formValues, stakeType: 'unstake' });

        expect(actions).toContainEqual(openModal({ type: 'unstake', accountKey: account.key }));
    });

    it('reopens unstake for the same account after a broadcast failure', async () => {
        pushTransactionMock.mockResolvedValue({ success: false, error: { message: 'Rejected' } });

        const flow = createStakeFlow();
        const original = openModal({ type: 'unstake', accountKey: account.key });
        flow.dispatch(original);
        await signStakeTransaction({ ...formValues, stakeType: 'unstake' }, flow);

        expect(
            flow.actions.filter(
                action => openModal.match(action) && action.payload.type === 'unstake',
            ),
        ).toHaveLength(2);
        expect(selectModal(flow.getState())).toMatchObject({ payload: original.payload });
    });
});
