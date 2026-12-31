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
                    data: { blockHeight: 0, blockTime: 0, minFee: 100, maxFee: 100, levels: [] },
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

    return { result, actions };
};

describe('useSendForm Stellar submit', () => {
    beforeEach(() => {
        jest.clearAllMocks();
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

const fulfilledComposeAction = (payload: PrecomposedLevels) => ({
    type: 'composeSendFormTransactionFeeLevelsThunk/fulfilled',
    payload,
    meta: { requestId: 'requestId', requestStatus: 'fulfilled', arg: undefined },
});

type RenderSendFormParams = {
    feeLevels?: PrecomposedLevels;
    onStoreFeeLevels?: (feeLevels: unknown) => void;
    scanned?: { savedDraft: object; onStoreDraft: (draft: unknown) => void };
};

const renderSendForm = ({
    feeLevels = {},
    onStoreFeeLevels,
    scanned,
}: RenderSendFormParams = {}) => {
    const store = createStoreFromPreloadedState({
        device: { devices: [], selectedDevice: undefined },
        wallet: {
            accounts: [xrpAccount],
            fees: { [xrpSymbol]: { status: 'loaded', data: feeInfo } },
            send: {
                drafts: scanned ? { [xrpAccount.key]: scanned.savedDraft } : {},
                feeLevels,
            },
            settings: { networkReserve: false },
        },
    });
    const { dispatch } = store;
    store.dispatch = ((action: UnknownAction) => {
        if (transactionManagementActions.storeFeeLevels.match(action)) {
            onStoreFeeLevels?.(action.payload.feeLevels);
        }
        if (sendFormActions.storeDraft.match(action)) {
            scanned?.onStoreDraft(action.payload.formState);
        }

        return dispatch(action);
    }) as typeof store.dispatch;

    return renderHookWithStoreProvider(
        () => {
            const sendForm = useSendForm(xrpAccount.key, undefined, !!scanned);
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
        pendingComposes.length = 0;
        jest.mocked(composeSendFormTransactionFeeLevelsThunk).mockImplementation((() => {
            const compose = createDeferred<PrecomposedLevels>();
            pendingComposes.push(compose);

            return () => compose.promise.then(fulfilledComposeAction);
        }) as unknown as typeof composeSendFormTransactionFeeLevelsThunk);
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

    it('replaces the saved draft only once a scanned payment is valid', async () => {
        const drafts: unknown[] = [];
        const savedDraft = {
            setMaxOutputId: 0,
            destinationTag: '1',
            outputs: [{ address: recipientB, amount: '9' }],
        };
        const { result } = await renderSendForm({
            scanned: { savedDraft, onStoreDraft: draft => drafts.push(draft) },
        });
        const { form } = result.current!;
        expect(form.getValues('destinationTag')).toBeFalsy();
        expect(form.getValues('setMaxOutputId')).toBeUndefined();

        await act(() => form.setValue('isDestinationTagEnabled', false));
        await enterOutput(form, recipientA, '0.5');
        await waitFor(() => expect(pendingComposes).toHaveLength(1));
        await resolveCompose(0, belowReserveLevels);
        expect(drafts).toEqual([]);

        await enterOutput(form, recipientA, '5');
        await waitFor(() => expect(pendingComposes).toHaveLength(2));
        await resolveCompose(1, composedLevels);
        expect(drafts).toMatchObject([{ outputs: [{ address: recipientA, amount: '5' }] }]);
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
