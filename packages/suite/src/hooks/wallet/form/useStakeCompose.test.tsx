import { useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { IntlProvider } from 'react-intl';

import { act } from '@testing-library/react';

import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { asNetworkSymbol, getNetwork } from '@suite-common/wallet-config';
import {
    type ComposeActionContext,
    type PrecomposedTransactionFinal,
    type StakeFormState,
} from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';

import { composeTransaction } from '#src/actions/wallet/stakeActions';

import { useStakeCompose } from './useStakeCompose';
import { type MockSuiteState } from '../../../../mocks/mockInitialAppState';

jest.mock('#src/actions/wallet/stakeActions', () => ({
    composeTransaction: jest.fn(),
}));

const composeTransactionMock = composeTransaction as jest.Mock;

const composeActionContext = (): ComposeActionContext => ({
    account: mockWalletAccount({ symbol: asNetworkSymbol('ada') }),
    network: getNetwork(asNetworkSymbol('ada')),
    feeInfo: {
        blockHeight: 0,
        blockTime: 20,
        minFee: 44,
        maxFee: 44,
        minPriorityFee: 0,
        levels: [],
    },
});

const renderStakeCompose = (setErrorSpy?: jest.Mock) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({ preloadedState: {} });

    return renderHookWithStoreProvider(
        () => {
            const methods = useForm<StakeFormState>();
            const setError: typeof methods.setError = useCallback(
                (...args) => {
                    setErrorSpy?.(...args);
                    methods.setError(...args);
                },
                [methods],
            );

            return useStakeCompose({ ...methods, setError, state: composeActionContext() });
        },
        {
            services,
            wrapper: ({ children }) => <IntlProvider locale="en">{children}</IntlProvider>,
        },
    );
};

describe('useStakeCompose', () => {
    beforeEach(() => {
        composeTransactionMock.mockReset();
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('prepares the selected fee for the pending click when reconnect makes composition possible', async () => {
        composeTransactionMock.mockReturnValue(() => Promise.resolve(undefined));
        const { result } = renderStakeCompose();
        await act(() => result.current.composeRequest());
        expect(result.current.composedLevels).toBeUndefined();

        const transactionInfo: PrecomposedTransactionFinal = {
            type: 'final',
            fee: '123',
            feePerByte: '1',
            bytes: 123,
            totalSpent: '1123',
            inputs: [],
            outputs: [],
            outputsPermutation: [],
            max: undefined,
        };
        composeTransactionMock.mockReturnValue(() => Promise.resolve({ normal: transactionInfo }));
        await act(async () => {
            await expect(result.current.getTransactionForSigning()).resolves.toMatchObject({
                transactionInfo,
            });
        });
    });

    it('settles a rejected compose instead of letting it escape as an unhandled rejection', async () => {
        const utxoAddress = 'addr1q9utxo';
        composeTransactionMock.mockReturnValue(() =>
            Promise.reject(
                new Error(`Invalid parameter "account.utxo" (= [{"address":"${utxoAddress}"}])`),
            ),
        );

        const { result } = renderStakeCompose();

        await act(async () => {
            await expect(result.current.composeRequest()).resolves.toBeUndefined();
        });

        expect(composeTransactionMock).toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
        expect(result.current.composedLevels).toBeUndefined();
    });

    it('does not log the rejection message, which may embed the composed account payload', async () => {
        const utxoAddress = 'addr1q9utxo';
        composeTransactionMock.mockReturnValue(() =>
            Promise.reject(
                new Error(`Invalid parameter "account.utxo" (= [{"address":"${utxoAddress}"}])`),
            ),
        );

        const { result } = renderStakeCompose();

        await act(async () => {
            await result.current.composeRequest();
        });

        expect(JSON.stringify(jest.mocked(console.warn).mock.calls)).not.toContain(utxoAddress);
    });

    it('sets a composed error level on the form once', async () => {
        composeTransactionMock.mockReturnValue(() =>
            Promise.resolve({
                normal: {
                    type: 'error',
                    error: 'AMOUNT_IS_NOT_ENOUGH',
                    errorMessage: { id: 'AMOUNT_IS_NOT_ENOUGH' },
                },
            }),
        );
        const setErrorSpy = jest.fn();

        const { result } = renderStakeCompose(setErrorSpy);

        await act(async () => {
            await result.current.composeRequest();
        });

        expect(setErrorSpy).toHaveBeenCalledTimes(1);
    });
});
