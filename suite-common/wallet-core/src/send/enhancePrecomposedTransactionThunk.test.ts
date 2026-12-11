import type { EnhancePrecomposedTransaction } from '@suite-common/networks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account, type FormState } from '@suite-common/wallet-types';
import { mock } from '@trezor/dependency-injection';
import type { PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { sendFormActions } from './sendFormActions';
import {
    type EnhancePrecomposedTransactionThunkDeps,
    type EnhancePrecomposedTransactionThunkState,
    enhancePrecomposedTransactionThunk,
} from './sendFormThunks';

const ethSymbol = asNetworkSymbol('eth');
const account = {
    symbol: ethSymbol,
    networkType: 'ethereum',
    key: 'eth-account',
} as unknown as Account;
const formState = { outputs: [] } as unknown as FormState;
const precomposedTransaction = {
    type: 'final',
    outputs: [],
} as unknown as PrecomposedTransactionFinal;

describe('enhancePrecomposedTransactionThunk', () => {
    it('delegates to networks.enhancePrecomposedTransaction and stores the enhanced transaction', async () => {
        const device = mockSuiteDevice(undefined, {
            major_version: 2,
            minor_version: 13,
            patch_version: 0,
        });
        const enhancedTransaction = {
            ...precomposedTransaction,
            fee: '100',
        } as PrecomposedTransactionFinal;
        const enhancePrecomposedTransaction = mock<EnhancePrecomposedTransaction>(() =>
            Promise.resolve({
                precomposedTransaction: enhancedTransaction,
                isTokenKnown: true,
            }),
        );
        const { store } = createTestCompositionRoot<
            EnhancePrecomposedTransactionThunkDeps,
            EnhancePrecomposedTransactionThunkState
        >({
            preloadedState: {
                device: { selectedDevice: device },
            } as EnhancePrecomposedTransactionThunkState,
            services: () => ({
                networks: { enhancePrecomposedTransaction },
            }),
        }).services;

        const result = await store
            .dispatch(
                enhancePrecomposedTransactionThunk({
                    transactionFormValues: formState,
                    precomposedTransaction,
                    selectedAccount: account,
                }),
            )
            .unwrap();

        expect(enhancePrecomposedTransaction).toHaveBeenCalledWith(ethSymbol, {
            formState,
            precomposedTransaction,
            device,
        });
        expect(result).toBe(enhancedTransaction);
        expect(store.getActions()).toContainEqual(
            sendFormActions.storePrecomposedTransaction({
                formState,
                precomposedTransaction: {
                    ...enhancedTransaction,
                    createdTimestamp: expect.any(Number),
                    isTokenKnown: true,
                },
                accountKey: account.key,
            }),
        );
    });

    it('rejects with a typed send form error when no device is selected', async () => {
        const enhancePrecomposedTransaction = mock<EnhancePrecomposedTransaction>();
        const { store } = createTestCompositionRoot<
            EnhancePrecomposedTransactionThunkDeps,
            EnhancePrecomposedTransactionThunkState
        >({
            preloadedState: {
                device: { selectedDevice: undefined },
            } as EnhancePrecomposedTransactionThunkState,
            services: () => ({
                networks: { enhancePrecomposedTransaction },
            }),
        }).services;

        await expect(
            store
                .dispatch(
                    enhancePrecomposedTransactionThunk({
                        transactionFormValues: formState,
                        precomposedTransaction,
                        selectedAccount: account,
                    }),
                )
                .unwrap(),
        ).rejects.toEqual({ error: 'enhance-transaction-failed', message: 'Device not found' });
        expect(enhancePrecomposedTransaction).not.toHaveBeenCalled();
    });
});
