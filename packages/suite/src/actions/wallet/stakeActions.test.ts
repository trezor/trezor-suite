import { type UnknownAction } from '@reduxjs/toolkit';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { modalReducer, openModal } from '@suite/modal';
import { deviceInitialState } from '@suite-common/device';
import { mockStakingQueryClient } from '@suite-common/earn-staking/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import {
    initialWalletSettingsState,
    prepareStakeReducer,
    selectStake,
    selectStakeAccountKey,
    sendFormActions,
    stakeActions,
    stakeInitialState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type Account, type StakeFormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { asGetter } from '@trezor/dependency-injection';
import { getStakeFormsDefaultValues } from '@trezor/network-ethereum-suite-common';
import {
    type PrecomposedTransactionFinal,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { SOLANA_PUSH_ERROR_CODES } from '@trezor/network-solana/constants';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import {
    type SignTransactionThunkDeps,
    type SignTransactionThunkState,
    signTransactionThunk,
} from './stakeActions';
import { cancelSigningModalOnDisconnectThunk } from '../suite/cancelSigningModalOnDisconnectThunk';

const mockCardanoSignTransactionThunk = jest.fn();
const mockNotifyEarnTransactionBroadcastThunk = jest.fn();
const mockAddFakePendingCardanoTxThunk = jest.fn();
const mockAddFakePendingSolanaStakeTxThunk = jest.fn();
const mockSyncAccountsWithBlockchainThunk = jest.fn();

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    notifyEarnTransactionBroadcastThunk: (params: unknown) =>
        mockNotifyEarnTransactionBroadcastThunk(params),
    addFakePendingCardanoTxThunk: (params: unknown) => mockAddFakePendingCardanoTxThunk(params),
    addFakePendingSolanaStakeTxThunk: (params: unknown) =>
        mockAddFakePendingSolanaStakeTxThunk(params),
    syncAccountsWithBlockchainThunk: (symbol: unknown) =>
        mockSyncAccountsWithBlockchainThunk(symbol),
}));

jest.mock('./stake/stakeFormEthereumActions', () => ({
    signTransactionThunk: () => () => Promise.resolve('signed-eth-tx'),
}));

jest.mock('./stake/stakeFormCardanoActions', () => ({
    signTransactionThunk: (params: unknown) => mockCardanoSignTransactionThunk(params),
}));

const mockSignedSolanaTxMeta = {
    deviceAmountLamports: '1000000000',
    feeLamports: '5000',
    rentLamports: '0',
    feeIncludingRentLamports: '5000',
    lastValidBlockHeight: 1_200,
};

jest.mock('./stake/stakeFormSolanaActions', () => ({
    signTransactionThunk: () => () =>
        Promise.resolve({ serializedTx: 'signedsoltx', solanaTxMeta: mockSignedSolanaTxMeta }),
}));

// The runtime is reduced to the signature reader the recovery of an unconfirmed push calls.
jest.mock('@trezor/network-solana/runtime', () => ({
    __esModule: true,
    default: () =>
        Promise.resolve({ getTransactionSignature: (rawTx: string) => `signature(${rawTx})` }),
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

const createStakeFlow = (stakeAccount = account) => {
    const stakeReducer = prepareStakeReducer(undefined);
    let actions: unknown[] = [];

    // The thunks read the stake and modal state they themselves write, so the recorded actions are
    // reduced through the real reducers. There is no selected account in this state at all.
    const getState = () =>
        ({
            device: { ...deviceInitialState, selectedDevice: mockSuiteDevice() },
            messageSystem: messageSystemInitialState,
            modal: (actions as UnknownAction[]).reduce(
                modalReducer,
                modalReducer(undefined, { type: 'init' }),
            ),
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

const signSolanaStakeTransaction = async () => {
    const solAccount = mockWalletAccount({ symbol: asNetworkSymbol('sol') });
    const flow = createStakeFlow(solAccount);
    const reviewed = flow.onDispatch((action, resolve) => {
        if (openModal.match(action) && action.payload.type === 'review-transaction') {
            action.payload.decision.resolve(true);
            resolve();
        }
    });

    await signTransactionThunk({
        accountKey: solAccount.key,
        formValues,
        transactionInfo: {
            ...transactionInfo,
            solanaTxMeta: { ...mockSignedSolanaTxMeta, lastValidBlockHeight: 1_000 },
        },
    })(flow.dispatch, flow.getState, flow.extra);
    await reviewed;

    return { ...flow, solAccount };
};

const signStakeTransaction = async (stakeForm = formValues) => {
    const flow = createStakeFlow();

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
        mockAddFakePendingSolanaStakeTxThunk.mockReturnValue({ type: 'mock/addFakePendingTx' });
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

    it('forgets the review account once the transaction is pushed', async () => {
        const { getState } = await signStakeTransaction();

        expect(selectStakeAccountKey(getState())).toBeUndefined();
        expect(selectStake(getState()).precomposedTx).toBeUndefined();
    });

    it('forgets the review account when signing is cancelled on the device', async () => {
        mockCardanoSignTransactionThunk.mockReturnValue(() =>
            Promise.resolve({ message: 'Failure_ActionCancelled' }),
        );

        const { getState } = await signStakeTransaction();

        expect(pushTransactionMock).not.toHaveBeenCalled();
        expect(selectStakeAccountKey(getState())).toBeUndefined();
        expect(selectStake(getState()).precomposedTx).toBeUndefined();
    });

    it('keeps the review account for a retry when signing times out', async () => {
        mockCardanoSignTransactionThunk.mockReturnValue(() =>
            Promise.resolve({ message: 'tx-timeout' }),
        );

        const { getState } = await signStakeTransaction();

        expect(pushTransactionMock).not.toHaveBeenCalled();
        expect(selectStakeAccountKey(getState())).toBe(account.key);
    });

    it('reopens unstake for the same account after signing is cancelled', async () => {
        mockCardanoSignTransactionThunk.mockReturnValue(() =>
            Promise.resolve({ message: 'Failure_ActionCancelled' }),
        );

        const { actions } = await signStakeTransaction({ ...formValues, stakeType: 'unstake' });

        expect(actions).toContainEqual(openModal({ type: 'unstake', accountKey: account.key }));
    });

    it('reopens change-delegate with an error when signing preparation throws', async () => {
        mockCardanoSignTransactionThunk.mockReturnValue(() =>
            Promise.reject(new Error('Rejected account payload')),
        );

        const { actions, getState } = await signStakeTransaction({
            ...formValues,
            stakeType: 'change-delegate',
        });

        expect(pushTransactionMock).not.toHaveBeenCalled();
        expect(selectStake(getState()).precomposedTx).toBeUndefined();
        expect(actions).toContainEqual(openModal({ type: 'change-delegate', account }));
        expect(actions).toContainEqual(
            expect.objectContaining({
                payload: expect.objectContaining({
                    type: 'sign-tx-error',
                    error: 'TR_STAKE_TX_PREPARATION_FAILED',
                }),
            }),
        );
    });

    it('tracks a Solana stake the node may have taken instead of offering another signature', async () => {
        pushTransactionMock.mockResolvedValue({
            success: false,
            error: {
                code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
                message: 'The transaction may have been sent.',
            },
        });

        const { actions, solAccount } = await signSolanaStakeTransaction();
        const txid = 'signature(signedsoltx)';

        expect(mockNotifyEarnTransactionBroadcastThunk).toHaveBeenCalledWith(
            expect.objectContaining({ account: solAccount, txid, flow: 'stake', stage: 'pending' }),
        );
        expect(mockAddFakePendingSolanaStakeTxThunk).toHaveBeenCalledWith(
            expect.objectContaining({ account: solAccount, txid, stakeType: 'stake' }),
        );
        expect(actions).not.toContainEqual(
            expect.objectContaining({
                payload: expect.objectContaining({ type: 'broadcast-tx-error' }),
            }),
        );
        expect(actions).not.toContainEqual(
            expect.objectContaining({ payload: expect.objectContaining({ type: 'stake' }) }),
        );
    });

    it('reopens stake for a Solana push the node refused', async () => {
        pushTransactionMock.mockResolvedValue({
            success: false,
            error: { code: SOLANA_PUSH_ERROR_CODES.connectionLost, message: 'Refused' },
        });

        const { actions, solAccount } = await signSolanaStakeTransaction();

        expect(mockAddFakePendingSolanaStakeTxThunk).not.toHaveBeenCalled();
        expect(actions).toContainEqual(
            openModal({ type: 'stake', flow: EarnFlow.Stake, account: solAccount }),
        );
    });

    it('keeps a pending Solana stake as long as the transaction that was signed', async () => {
        await signSolanaStakeTransaction();

        expect(mockAddFakePendingSolanaStakeTxThunk).toHaveBeenCalledWith(
            expect.objectContaining({
                txid: TXID,
                precomposedTransaction: expect.objectContaining({
                    solanaTxMeta: mockSignedSolanaTxMeta,
                }),
            }),
        );
    });

    it('reopens unstake for the same account after a broadcast failure', async () => {
        pushTransactionMock.mockResolvedValue({ success: false, error: { message: 'Rejected' } });

        const { actions } = await signStakeTransaction({ ...formValues, stakeType: 'unstake' });

        expect(actions).toContainEqual(openModal({ type: 'unstake', accountKey: account.key }));
    });
});
