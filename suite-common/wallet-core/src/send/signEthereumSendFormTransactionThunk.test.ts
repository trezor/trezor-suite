import { combineReducers } from '@reduxjs/toolkit';

import { deviceInitialState } from '@suite-common/device';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type FormState, type RbfTransactionParams } from '@suite-common/wallet-types';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { sendFormActions } from './sendFormActions';
import { prepareSendFormReducer } from './sendFormReducer';
import { signTransactionThunk } from './sendFormThunks';
import { blockchainInitialState } from '../blockchain/blockchainReducer';
import { initialWalletSettingsState } from '../settings/walletSettingsReducer';
import { transactionsInitialState } from '../transactions/transactionsReducer';
import { confirmedNonces, ethAccount, evmTx } from './__fixtures__/evmFixtures';

const precomposedTransaction = {
    type: 'final',
    feeLimit: '21000',
    maxFeePerGas: '20',
    maxPriorityFeePerGas: '2',
    feePerByte: '20',
    token: undefined,
} as any;

const ethereumRbf = (ethereumNonce: number) =>
    ({ type: 'ethereum', ethereumNonce }) as unknown as RbfTransactionParams;

const formState = (overrides?: Partial<FormState>): FormState =>
    ({
        outputs: [{ type: 'payment', address: '0xabc', amount: '0' }],
        selectedFee: 'normal',
        options: ['broadcast'],
        ...overrides,
    }) as unknown as FormState;

const sendReducer = prepareSendFormReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadFormDrafts: mockReducer() },
});

const initStore = (txs = confirmedNonces(6)) => {
    const reducer = combineReducers({
        device: () => ({ ...deviceInitialState, selectedDevice: mockSuiteDevice() }),
        wallet: combineReducers({
            accounts: () => [ethAccount],
            blockchain: () => blockchainInitialState,
            send: sendReducer,
            transactions: () => ({
                ...transactionsInitialState,
                transactions: { [ethAccount.key]: txs },
            }),
            settings: () => initialWalletSettingsState,
        }),
    });

    return createTestCompositionRoot<void, ReturnType<typeof reducer>>({ reducer }).services.store;
};

const sign = (store: ReturnType<typeof initStore>, form: FormState) =>
    store
        .dispatch(
            signTransactionThunk({
                formState: form,
                precomposedTransaction,
                selectedAccount: ethAccount,
            }),
        )
        .unwrap();

describe('Ethereum send signing', () => {
    let signMock: jest.SpyInstance;

    beforeEach(() => {
        jest.spyOn(TrezorBlockchain, 'getAccountInfo').mockResolvedValue({
            success: true,
            payload: { misc: { nonce: '6' } },
        } as any);
        signMock = jest.spyOn(TrezorConnect, 'ethereumSignTransaction').mockResolvedValue({
            success: true,
            payload: { serializedTx: '0xsigned' },
        } as any);
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => jest.restoreAllMocks());

    it('skips signing when the review is discarded during nonce lookup', async () => {
        const store = initStore();
        jest.spyOn(TrezorBlockchain, 'getAccountInfo').mockImplementationOnce(() => {
            store.dispatch(sendFormActions.discardTransaction());

            return Promise.reject(new Error('backend unavailable'));
        });

        await expect(sign(store, formState())).rejects.toMatchObject({
            errorCode: 'Method_Cancel',
        });
        expect(signMock).not.toHaveBeenCalled();
    });

    it('ignores a late device signature and allows the next review to sign', async () => {
        const store = initStore();
        const form = formState();
        signMock.mockImplementationOnce(() => {
            store.dispatch(sendFormActions.discardTransaction());

            return Promise.resolve({ success: true, payload: { serializedTx: 'obsolete' } });
        });

        await expect(sign(store, form)).rejects.toMatchObject({ errorCode: 'Method_Cancel' });
        expect(store.getState().wallet.send.serializedTx).toBeUndefined();

        await sign(store, form);
        expect(store.getState().wallet.send.serializedTx?.tx).toBe('0xsigned');
    });

    it('rejects a custom nonce below the confirmed nonce', async () => {
        // confirmed 0..5 -> confirmed nonce 6, next 6
        await expect(sign(initStore(), formState({ ethereumNonce: '3' }))).rejects.toMatchObject({
            error: 'sign-transaction-failed',
            message: expect.stringContaining('below the confirmed nonce'),
        });
        expect(signMock).not.toHaveBeenCalled();
    });

    it('signs a custom nonce above the next expected one (gap allowed)', async () => {
        // confirmed 0..5 -> next 6; nonce 9 leaves a gap, which is now permitted (warned in the UI).
        await sign(initStore(), formState({ ethereumNonce: '9' }));

        expect(signMock).toHaveBeenCalledTimes(1);
        expect(signMock.mock.calls[0][0].transaction.nonce).toBe('0x9');
    });

    it('signs with a valid custom nonce', async () => {
        await sign(initStore(), formState({ ethereumNonce: '6' }));

        expect(signMock).toHaveBeenCalledTimes(1);
        expect(signMock.mock.calls[0][0].transaction.nonce).toBe('0x6');
    });

    it('uses the RBF nonce when rbfParams are set', async () => {
        const store = initStore([...confirmedNonces(6), evmTx(13, { confirmed: false })]);

        await sign(store, formState({ rbfParams: ethereumRbf(13) }));

        expect(signMock.mock.calls[0][0].transaction.nonce).toBe('0xd'); // 13
    });
});
