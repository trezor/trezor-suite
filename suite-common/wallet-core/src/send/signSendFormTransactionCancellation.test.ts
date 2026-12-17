import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asGetter, createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { err } from '@trezor/type-utils';

import {
    type SignSendFormTransactionDeps,
    createSignSendFormTransaction,
} from './createSignSendFormTransaction';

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
    const deps = createMockDeps<SignSendFormTransactionDeps>({
        getSelectedDevice: asGetter(() => mockSuiteDevice()),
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
        notifySignError: jest.fn(),
        storeSignedTransaction: jest.fn(),
        onSignStart: jest.fn(),
        onSignError: jest.fn(),
    });
    const signSendFormTransaction = createSignSendFormTransaction(deps);

    const result = await signSendFormTransaction(createSignParams());

    expect(result).toEqual(
        err({
            error: 'sign-transaction-failed',
            errorCode: 'Method_Cancel',
            message: 'User canceled the signing process.',
        }),
    );
    expect(deps.notifySignError).not.toHaveBeenCalled();
    expect(deps.onSignStart).toHaveBeenCalledTimes(1);
    expect(deps.onSignError).toHaveBeenCalledWith({
        error: 'sign-transaction-failed',
        errorCode: 'Method_Cancel',
        message: 'User canceled the signing process.',
    });
});

it('notifies sign-tx-error and returns undefined error when signTransaction throws', async () => {
    const deps = createMockDeps<SignSendFormTransactionDeps>({
        getSelectedDevice: asGetter(() => mockSuiteDevice()),
        networks: {
            signTransaction: () => Promise.reject(new Error('No gas price provided')),
        },
        notifySignError: jest.fn(),
        storeSignedTransaction: jest.fn(),
        onSignStart: jest.fn(),
        onSignError: jest.fn(),
    });
    const signSendFormTransaction = createSignSendFormTransaction(deps);

    const result = await signSendFormTransaction(createSignParams());

    expect(result).toEqual(err(undefined));
    expect(deps.notifySignError).toHaveBeenCalledWith('unknown-error');
    expect(deps.onSignStart).toHaveBeenCalledTimes(1);
    expect(deps.onSignError).toHaveBeenCalledWith(undefined);
});
