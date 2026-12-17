import { createTestCompositionRoot } from '@suite-common/test-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { err } from '@trezor/type-utils';

import {
    type SignTransactionThunkDeps,
    type SignTransactionThunkState,
    signTransactionThunk,
} from './sendFormThunks';

jest.mock('@suite-common/device', () => ({
    ...jest.requireActual('@suite-common/device'),
    selectSelectedDevice: () => ({ path: 'test-device' }),
}));

const createSignParams = () => ({
    selectedAccount: mockWalletAccount({
        symbol: asNetworkSymbol('eth'),
    }),
    formState: {
        outputs: [],
        options: ['broadcast' as const],
        feePerUnit: '1',
        feeLimit: '21000',
        isCoinControlEnabled: false,
        hasCoinControlBeenOpened: false,
        selectedUtxos: [],
    },
    precomposedTransaction: {
        type: 'final' as const,
        inputs: [],
        outputs: [],
        fee: '0',
        totalSpent: '0',
        feePerByte: '1',
        bytes: 1,
        outputsPermutation: [],
    },
});

it('preserves a machine-readable cancellation code when translating the app cancellation marker', async () => {
    const { store } = createTestCompositionRoot<
        SignTransactionThunkDeps,
        SignTransactionThunkState
    >({
        preloadedState: {},
        services: () => ({
            networks: {
                signTransaction: () =>
                    Promise.resolve(
                        err({
                            error: 'sign-transaction-failed',
                            errorCode: 'Method_Cancel',
                            message: 'tx-cancelled',
                        }),
                    ),
            },
        }),
    }).services;

    await expect(
        store.dispatch(signTransactionThunk(createSignParams())).unwrap(),
    ).rejects.toMatchObject({
        error: 'sign-transaction-failed',
        errorCode: 'Method_Cancel',
    });
});

it('logs, dispatches a sign-tx-error toast, and rejects via rejectWithValue when signTransaction throws', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
        const { store } = createTestCompositionRoot<
            SignTransactionThunkDeps,
            SignTransactionThunkState
        >({
            preloadedState: {},
            services: () => ({
                networks: {
                    signTransaction: () => Promise.reject(new Error('No gas price provided')),
                },
            }),
        }).services;

        const result = await store.dispatch(signTransactionThunk(createSignParams()));

        expect(result.meta.requestStatus).toBe('rejected');
        expect(result.payload).toBeUndefined();
        expect('error' in result ? result.error.message : undefined).toBe('Rejected');
        expect(consoleErrorSpy).toHaveBeenCalledWith(
            'signTransactionThunk failed for eth:',
            'No gas price provided',
        );
        expect(store.getActions()).toContainEqual(
            expect.objectContaining({
                type: notificationsActions.addToast.type,
                payload: expect.objectContaining({
                    type: 'sign-tx-error',
                    error: 'unknown-error',
                }),
            }),
        );
    } finally {
        consoleErrorSpy.mockRestore();
    }
});
