import { type UnknownAction } from '@reduxjs/toolkit';

import { mockAddressValidator } from '@suite-common/address/mocks';
import {
    composeSendFormTransactionFeeLevelsThunk,
    sendFormActions,
    useRefetchFees,
} from '@suite-common/wallet-core';
import { type FeeInfo } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import {
    AuthorizeDeviceStackRoutes,
    RootStackRoutes,
    SendStackRoutes,
} from '@suite-native/navigation';
import { signTransactionNativeThunk } from '@suite-native/send';
import {
    act,
    createStoreFromPreloadedState,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-native/test-utils-store';
import { transactionManagementActions } from '@suite-native/transaction-management';
import {
    type GeneralPrecomposedTransactionFinal,
    type PrecomposedLevels,
    type PrecomposedTransactionError,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { type Deferred, createDeferred } from '@trezor/utils';

import { useSendForm } from './useSendForm';

const mockSigningThunk = jest.fn();
const mockNavigation = { navigate: jest.fn(), popTo: jest.fn() };

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => mockNavigation,
}));
jest.mock('@suite-native/send', () => ({
    signTransactionNativeThunk: jest.fn(() => mockSigningThunk),
}));
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    composeSendFormTransactionFeeLevelsThunk: jest.fn(),
    updateFeeInfoThunk: () => () => undefined,
    useResolveNamedAddress: () => ({ mode: 'none', isResolving: false }),
    useRefetchFees: jest.fn(),
}));
jest.mock('@suite-native/transaction-management', () => ({
    ...jest.requireActual('@suite-native/transaction-management'),
    calculateFeeLevelsMaxAmountThunk: () => () => undefined,
    useSubscribeForSolanaBlockUpdates: () => undefined,
}));
const noSelectedUtxos: never[] = [];
jest.mock('./useUtxoSelection', () => ({
    useUtxoSelection: () => ({ selectedUtxos: noSelectedUtxos }),
}));
jest.mock('./useShowDeviceDisconnectedAlert', () => ({
    useShowDeviceDisconnectedAlert: () => jest.fn(),
}));
jest.mock('./useRequestDelayedNavigationToOutputsReview', () => ({
    useRequestDelayedNavigationToOutputsReview: () => jest.fn(),
}));

const account = mockWalletAccount({
    symbol: asNetworkSymbol('xlm'),
    balance: '100000000',
    availableBalance: '100000000',
});
const finalTransaction: GeneralPrecomposedTransactionFinal = {
    type: 'final',
    totalSpent: '1000100',
    fee: '100',
    feePerByte: '100',
    bytes: 0,
    inputs: [],
    outputs: [],
    outputsPermutation: [],
};

const renderUseSendForm = async () => {
    const store = createStoreFromPreloadedState({
        analytics: { instanceId: undefined },
        device: { devices: [], selectedDevice: undefined },
        wallet: {
            accounts: [account],
            blockchain: {},
            fees: {
                xlm: {
                    status: 'loaded',
                    data: {
                        blockHeight: 0,
                        blockTime: 0,
                        minFee: 100,
                        maxFee: 100,
                        levels: [{ label: 'normal', feePerUnit: '100', blocks: 1 }],
                    },
                },
            },
            send: {
                drafts: {
                    [account.key]: {
                        isDestinationTagEnabled: false,
                        outputs: [
                            {
                                type: 'payment',
                                address: 'GDESTINATION',
                                amount: '1',
                                fiat: '',
                                currency: { value: 'usd', label: 'USD' },
                                token: null,
                            },
                        ],
                    },
                },
                feeLevels: { normal: finalTransaction },
            },
        },
    });
    const { actions, dispatch } = createMockDispatch({
        getState: store.getState,
        extra: undefined,
    });

    const { result } = await renderHookWithStoreProvider(
        () => {
            const sendForm = useSendForm(account.key);

            // formState is a proxy that only updates the fields read during render.
            return {
                handleSubmitSendForm: sendForm?.handleSubmitSendForm,
                isFeeReady: sendForm?.isFeeReady,
                isSubmitting: sendForm?.form.formState.isSubmitting,
            };
        },
        {
            services: {
                store: { ...store, dispatch },
                networks: {
                    addressValidator: mockAddressValidator({ isAddressValid: () => true }),
                    getNamedAddressSupport: () => ({ isSupported: false, isNameLike: () => false }),
                },
            },
        },
    );

    await waitFor(() => expect(result.current.isFeeReady).toBe(true));

    return { result, actions };
};

const fulfilledComposeAction = (payload: PrecomposedLevels) => ({
    type: 'composeSendFormTransactionFeeLevelsThunk/fulfilled',
    payload,
    meta: { requestId: 'requestId', requestStatus: 'fulfilled', arg: undefined },
});

const mockComposeThunk = (compose: () => Promise<UnknownAction>) =>
    jest
        .mocked(composeSendFormTransactionFeeLevelsThunk)
        .mockReturnValue(
            compose as unknown as ReturnType<typeof composeSendFormTransactionFeeLevelsThunk>,
        );

describe('useSendForm Stellar submit', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockComposeThunk(() =>
            Promise.resolve(fulfilledComposeAction({ normal: finalTransaction })),
        );
    });

    it('keeps the form submitting until the signing request settles', async () => {
        const signing = createDeferred<unknown>();
        mockSigningThunk.mockReturnValue(signing.promise);
        const { result, actions } = await renderUseSendForm();

        // The submit is not awaited: it stays pending until signing settles, which is what is under test.
        await act(() => {
            void result.current.handleSubmitSendForm?.();
        });
        await waitFor(() => expect(mockSigningThunk).toHaveBeenCalledTimes(1));
        expect(signTransactionNativeThunk).toHaveBeenCalledWith({
            accountKey: account.key,
            tokenContract: undefined,
            feeLevel: finalTransaction,
        });
        expect(mockNavigation.navigate).toHaveBeenCalledWith(
            RootStackRoutes.AuthorizeDeviceStack,
            expect.objectContaining({ screen: AuthorizeDeviceStackRoutes.DeviceConnectionGuard }),
        );
        expect(result.current.isSubmitting).toBe(true);

        await act(async () => {
            signing.resolve({
                type: 'signTransaction/fulfilled',
                meta: { requestId: 'signing', requestStatus: 'fulfilled' },
            });
            await signing.promise;
        });
        await waitFor(() => expect(result.current.isSubmitting).toBe(false));
        expect(actions).not.toContainEqual(sendFormActions.discardTransaction());
    });

    it('ends the submission when the signing is cancelled', async () => {
        const signing = createDeferred<unknown>();
        mockSigningThunk.mockReturnValue(signing.promise);
        const { result } = await renderUseSendForm();

        // The submit is not awaited: it stays pending until signing settles, which is what is under test.
        await act(() => {
            void result.current.handleSubmitSendForm?.();
        });
        await waitFor(() => expect(result.current.isSubmitting).toBe(true));

        await act(async () => {
            signing.resolve({
                type: 'signTransaction/rejected',
                meta: { requestId: 'signing', requestStatus: 'rejected' },
                payload: { errorCode: 'Method_Cancel' },
            });
            await signing.promise;
        });
        await waitFor(() => expect(result.current.isSubmitting).toBe(false));
        expect(mockNavigation.popTo).toHaveBeenCalledWith(SendStackRoutes.SendOutputs, {
            accountKey: account.key,
            tokenContract: undefined,
        });
    });
});

const xrpSymbol = asNetworkSymbol('xrp');
const xrpAccount = mockWalletAccount({ symbol: xrpSymbol, availableBalance: '100000000' });
const recipientA = 'rRecipientA';
const recipientB = 'rRecipientB';

const feeInfo: FeeInfo = {
    blockHeight: 1,
    blockTime: 1,
    minFee: 12,
    maxFee: 100,
    minPriorityFee: 0,
    levels: [{ label: 'normal', feePerUnit: '12', blocks: 1 }],
};

const belowReserve: PrecomposedTransactionError = {
    type: 'error',
    error: 'AMOUNT_IS_LESS_THAN_RESERVE',
    errorMessage: { id: 'AMOUNT_IS_LESS_THAN_RESERVE', values: { reserve: '1' } },
};
const belowReserveLevels: PrecomposedLevels = { normal: belowReserve };
const composedLevels: PrecomposedLevels = {
    normal: {
        type: 'final',
        fee: '12',
        feePerByte: '12',
        totalSpent: '5000012',
        bytes: 0,
        inputs: [],
        outputs: [],
        outputsPermutation: [],
    },
};

const pendingComposes: Deferred<PrecomposedLevels>[] = [];

const rejectedComposeAction = () => ({
    type: 'composeSendFormTransactionFeeLevelsThunk/rejected',
    error: {},
    meta: { requestId: 'requestId', requestStatus: 'rejected', arg: undefined },
});

type RenderSendFormParams = {
    feeLevels?: PrecomposedLevels;
    onStoreFeeLevels?: (feeLevels: unknown) => void;
};

const renderSendForm = ({ feeLevels = {}, onStoreFeeLevels }: RenderSendFormParams = {}) => {
    const store = createStoreFromPreloadedState({
        device: { devices: [], selectedDevice: undefined },
        wallet: {
            accounts: [xrpAccount],
            fees: { [xrpSymbol]: { status: 'loaded', data: feeInfo } },
            send: { drafts: {}, feeLevels },
            settings: { networkReserve: false },
        },
    });
    const { dispatch } = store;
    store.dispatch = ((action: UnknownAction) => {
        if (transactionManagementActions.storeFeeLevels.match(action)) {
            onStoreFeeLevels?.(action.payload.feeLevels);
        }

        return dispatch(action);
    }) as typeof store.dispatch;

    return renderHookWithStoreProvider(
        () => {
            const sendForm = useSendForm(xrpAccount.key);
            void sendForm?.form.formState.isValid;

            return sendForm;
        },
        {
            services: {
                store,
                networks: {
                    addressValidator: mockAddressValidator({ isAddressValid: () => true }),
                    getNamedAddressSupport: () => ({ isNameLike: () => false }),
                },
            },
        },
    );
};

type SendForm = NonNullable<ReturnType<typeof useSendForm>>['form'];

const getAmountErrorType = (form: SendForm) => form.getFieldState('outputs.0.amount').error?.type;

const enterOutput = (form: SendForm, address: string, amount: string) =>
    act(() => {
        form.setValue('outputs.0.address', address);
        form.setValue('outputs.0.amount', amount, { shouldValidate: true });
    });

const resolveCompose = (index: number, levels: PrecomposedLevels) =>
    act(async () => {
        pendingComposes[index]?.resolve(levels);
        await pendingComposes[index]?.promise;
    });

describe('useSendForm compose results', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        pendingComposes.length = 0;
        mockComposeThunk(() => {
            const compose = createDeferred<PrecomposedLevels>();
            pendingComposes.push(compose);

            return compose.promise.then(fulfilledComposeAction, rejectedComposeAction);
        });
    });

    it('drops a compose that started before the latest edit', async () => {
        const storedFeeLevels: unknown[] = [];
        const { result } = await renderSendForm({
            onStoreFeeLevels: feeLevels => storedFeeLevels.push(feeLevels),
        });
        const { form } = result.current!;

        await enterOutput(form, recipientA, '0.5');
        await waitFor(() => expect(pendingComposes).toHaveLength(1));

        await act(() => form.setValue('outputs.0.amount', '5', { shouldValidate: true }));
        await resolveCompose(0, belowReserveLevels);

        expect(storedFeeLevels).toEqual([]);
        expect(getAmountErrorType(form)).toBeUndefined();

        await waitFor(() => expect(pendingComposes).toHaveLength(2));
        await resolveCompose(1, composedLevels);

        expect(storedFeeLevels).toEqual([composedLevels]);
    });

    it('offers the review only for the composed form values', async () => {
        const { result } = await renderSendForm({ feeLevels: composedLevels });
        const { form } = result.current!;
        const submit = () => act(() => result.current!.handleSubmitSendForm());

        await act(() => form.setValue('isDestinationTagEnabled', false));
        await enterOutput(form, recipientA, '5');
        await waitFor(() => expect(pendingComposes).toHaveLength(1));
        await resolveCompose(0, composedLevels);
        await waitFor(() => expect(result.current!.isFeeReady).toBe(true));

        await enterOutput(form, recipientB, '6');
        expect(result.current!.isFeeReady).toBe(false);
        await submit();
        expect(mockNavigation.navigate).not.toHaveBeenCalled();

        await waitFor(() => expect(pendingComposes).toHaveLength(2));
        await act(() => pendingComposes[1]?.reject(new Error('compose failed')));
        expect(result.current!.isFeeReady).toBe(false);

        await enterOutput(form, recipientB, '7');
        await waitFor(() => expect(pendingComposes).toHaveLength(3));
        await resolveCompose(2, composedLevels);
        await waitFor(() => expect(result.current!.isFeeReady).toBe(true));
        await submit();
        expect(mockNavigation.navigate).toHaveBeenCalled();
    });

    it.each<[string, (form: SendForm, submit: () => Promise<void>) => Promise<unknown>]>([
        [
            'just before the submit',
            (form, submit) => {
                form.setValue('outputs.0.address', recipientB);

                return submit();
            },
        ],
        [
            'during its validation',
            (form, submit) => {
                const submitting = submit();
                form.setValue('outputs.0.address', recipientB);

                return submitting;
            },
        ],
    ])('does not open the review of values changed %s', async (_, changeAndSubmit) => {
        const { result } = await renderSendForm({ feeLevels: composedLevels });
        const { form } = result.current!;
        await act(() => form.setValue('isDestinationTagEnabled', false));
        await enterOutput(form, recipientA, '5');
        await waitFor(() => expect(pendingComposes).toHaveLength(1));
        await resolveCompose(0, composedLevels);
        await waitFor(() => expect(result.current!.isFeeReady).toBe(true));

        await act(async () => {
            await changeAndSubmit(form, result.current!.handleSubmitSendForm);
        });

        expect(mockNavigation.navigate).not.toHaveBeenCalled();
    });

    it('flags the amount before storing the error levels of its compose', async () => {
        const amountErrorsOnStore: unknown[] = [];
        const { result } = await renderSendForm({
            onStoreFeeLevels: () =>
                amountErrorsOnStore.push(getAmountErrorType(result.current!.form)),
        });
        const { form } = result.current!;

        await enterOutput(form, recipientA, '0.5');
        await waitFor(() => expect(pendingComposes).toHaveLength(1));
        await resolveCompose(0, belowReserveLevels);

        expect(amountErrorsOnStore).toEqual(['recipient-compose-error']);
    });

    it('clears the error as soon as the amount or recipient is corrected', async () => {
        const { result } = await renderSendForm();
        const { form } = result.current!;

        await enterOutput(form, recipientA, '0.5');
        await waitFor(() => expect(pendingComposes).toHaveLength(1));
        await resolveCompose(0, belowReserveLevels);
        expect(getAmountErrorType(form)).toBe('recipient-compose-error');

        await act(() => form.setValue('outputs.0.amount', '2', { shouldValidate: true }));
        expect(getAmountErrorType(form)).toBeUndefined();

        await act(() => form.setValue('outputs.0.amount', '0.5', { shouldValidate: true }));
        expect(getAmountErrorType(form)).toBe('recipient-compose-error');

        await act(() => form.setValue('outputs.0.address', recipientB));
        await waitFor(() => expect(getAmountErrorType(form)).toBeUndefined());
    });

    it('refetches fees only while a compose error blocks the send', async () => {
        await renderSendForm({ feeLevels: belowReserveLevels });
        expect(useRefetchFees).toHaveBeenLastCalledWith({
            networkSymbol: xrpSymbol,
            isDisabled: false,
        });

        await renderSendForm({ feeLevels: composedLevels });
        expect(useRefetchFees).toHaveBeenLastCalledWith({
            networkSymbol: xrpSymbol,
            isDisabled: true,
        });
    });

    it('updates subunit amount and formState validity when outputs change', async () => {
        const { result } = await renderSendForm({ feeLevels: composedLevels });

        expect(result.current!.amount).toBe('-1');
        expect(result.current!.form.formState.isValid).toBe(false);

        await act(() => {
            result.current!.form.setValue('isDestinationTagEnabled', false);
        });
        await enterOutput(result.current!.form, recipientA, '0.5');
        await waitFor(() => expect(pendingComposes).toHaveLength(1));
        await resolveCompose(0, composedLevels);

        await waitFor(() => expect(result.current!.form.formState.isValid).toBe(true));
        expect(result.current!.amount).toBe('500000');
    });
});
