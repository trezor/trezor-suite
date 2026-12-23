import { type Store } from '@reduxjs/toolkit';

import { type DeviceRootState, deviceInitialState } from '@suite-common/device';
import { type TokenAddress } from '@suite-common/tokens';
import { type AccountsRootState, type FormDraftRootState } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { AuthorizeDeviceStackRoutes, RootStackRoutes } from '@suite-native/navigation';
import {
    act,
    createStoreFromPreloadedState,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-native/test-utils-store';
import {
    type NativeSendRootState,
    sendFormInitialState,
} from '@suite-native/transaction-management';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { STELLAR_BASE_RESERVE } from '@trezor/network-stellar/constants';
import { BigNumber, createDeferred } from '@trezor/utils';

import { useStellarFeeScreen } from './useStellarFeeScreen';

type State = AccountsRootState & DeviceRootState & FormDraftRootState & NativeSendRootState;

type UseStellarFeeScreenParams = Parameters<typeof useStellarFeeScreen>[0];

const mockShowAlert = jest.fn();
const mockTranslate = jest.fn(key => key);
const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockAddListener = jest.fn<
    () => void,
    [string, (event: { data: { action: { type: string } } }) => void]
>(() => jest.fn());
const mockRevealConfirmOnTrezorSheet = jest.fn();
const mockCloseSheet = jest.fn();
const mockFormGetValues = jest.fn();

let focusEffectCallback: (() => void) | undefined;

const triggerFocusEffect = () => {
    focusEffectCallback?.();
};

const accountKey = mockAccountKey({ symbol: asNetworkSymbol('xlm'), descriptor: 'stellar1' });

const mockAccount = {
    key: accountKey,
    symbol: 'xlm',
    networkType: 'stellar',
    descriptor: 'GAXSFOOGF4ELO5HT5PTN23T5XE6D5QWL3YBHSVQ2HWOFEJNYYMRJENBV',
    balance: '10000000000',
    availableBalance: '10000000000',
    formattedBalance: '1000',
    misc: {},
};

jest.mock('@suite-native/alerts', () => ({
    useAlert: () => ({
        showAlert: mockShowAlert,
    }),
}));

jest.mock('@suite-native/intl', () => ({
    ...jest.requireActual('@suite-native/intl'),
    useTranslate: () => ({
        translate: mockTranslate,
    }),
}));

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({
        navigate: mockNavigate,
        goBack: mockGoBack,
        addListener: mockAddListener,
    }),
    useFocusEffect: (callback: () => void) => {
        focusEffectCallback = callback;
    },
}));

jest.mock('@suite-native/confirm-on-trezor', () => ({
    ...jest.requireActual('@suite-native/confirm-on-trezor'),
    useConfirmOnTrezorController: () => ({
        revealConfirmOnTrezorSheet: mockRevealConfirmOnTrezorSheet,
        confirmOnTrezorRef: { current: null },
        closeSheet: mockCloseSheet,
    }),
}));

jest.mock('@suite-native/atoms', () => ({
    ...jest.requireActual('@suite-native/atoms'),
    useBottomSheetModal: () => ({
        bottomSheetRef: { current: null },
        openModal: jest.fn(),
        closeModal: jest.fn(),
    }),
}));

jest.mock('@suite-common/device', () => ({
    ...jest.requireActual('@suite-common/device'),
    selectDeviceButtonRequestsCodes: jest.fn(),
    selectIsDeviceConnected: jest.fn(),
    selectIsDeviceConnectedAndAuthorized: jest.fn(),
}));

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    activateStellarTokenThunk: jest.fn(),
    deactivateStellarTokenThunk: jest.fn(),
    selectAccountByKey: jest.fn(),
    selectDeepCopyOfFormDraft: jest.fn(),
    fetchAndUpdateAccountThunk: jest.fn(),
}));

jest.mock('@suite-native/transaction-management', () => ({
    ...jest.requireActual('@suite-native/transaction-management'),
    selectFeeLevels: jest.fn(),
    useFeesManagement: jest.fn(),
}));

jest.mock('./useStellarTokenInfo', () => ({
    useStellarTokenInfo: (tokenContract: string) => {
        if (tokenContract === 'USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN') {
            return {
                tokenInfo: {
                    symbol: 'USDC',
                    name: 'USD Coin',
                    homeDomain: 'centre.io',
                    contract: tokenContract,
                },
            };
        }

        const [symbol = ''] = tokenContract.split('-');

        return {
            tokenInfo: {
                symbol,
                name: undefined,
                homeDomain: undefined,
                contract: tokenContract,
            },
        };
    },
}));

jest.mock('../thunks', () => ({
    getStellarTokenFormDraftKey: (accountKeyParam: AccountKey, tokenContract: string) =>
        `stellar-token/${accountKeyParam}/${tokenContract}`,
    updateStellarTokenSelectedFeeLevelThunk: jest.fn(),
}));

const mockSelectAccountByKey = jest.requireMock('@suite-common/wallet-core').selectAccountByKey;
const mockSelectDeviceButtonRequestsCodes =
    jest.requireMock('@suite-common/device').selectDeviceButtonRequestsCodes;
const mockSelectIsDeviceConnected =
    jest.requireMock('@suite-common/device').selectIsDeviceConnected;
const mockSelectIsDeviceConnectedAndAuthorized =
    jest.requireMock('@suite-common/device').selectIsDeviceConnectedAndAuthorized;
const mockSelectDeepCopyOfFormDraft = jest.requireMock(
    '@suite-common/wallet-core',
).selectDeepCopyOfFormDraft;
const mockFetchAndUpdateAccountThunk = jest.requireMock(
    '@suite-common/wallet-core',
).fetchAndUpdateAccountThunk;

const mockSelectFeeLevels = jest.requireMock(
    '@suite-native/transaction-management',
).selectFeeLevels;
const mockUseFeesManagement = jest.requireMock(
    '@suite-native/transaction-management',
).useFeesManagement;

const createFulfilledResult = () => ({
    type: 'stellar-token/fulfilled',
    meta: { requestStatus: 'fulfilled', requestId: 'test-request' },
});

const createRejectedResult = (payload?: { error?: string; message?: string }) => ({
    type: 'stellar-token/rejected',
    payload,
    meta: { requestStatus: 'rejected', requestId: 'test-request' },
});

describe(useStellarFeeScreen.name, () => {
    let store: Store<State>;

    const mockThunkAction = jest.requireMock('@suite-common/wallet-core').activateStellarTokenThunk;
    const mockOnSuccess = jest.fn();

    const KNOWN_USDC_CONTRACT =
        'USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN' as TokenAddress;
    const UNKNOWN_TOKEN_CONTRACT =
        'UNKNOWN-GC2QJHYZSO5UV5DZYAQIQMSSGXERQPJC54PLA7NPLWTC7Y2TQFUT4QA7' as TokenAddress;

    const defaultProps: UseStellarFeeScreenParams = {
        accountKey,
        tokenContract: KNOWN_USDC_CONTRACT,
        mode: 'activation',
        onSuccess: mockOnSuccess,
    };

    const renderUseStellarFeeScreen = (props: UseStellarFeeScreenParams = defaultProps) =>
        renderHookWithStoreProvider(hookProps => useStellarFeeScreen(hookProps), {
            services: { store },
            initialProps: props,
        });

    beforeEach(() => {
        jest.clearAllMocks();
        focusEffectCallback = undefined;
        const state: State = {
            device: deviceInitialState,
            wallet: {
                accounts: [],
                formDrafts: {},
                send: sendFormInitialState,
            },
        };
        store = createStoreFromPreloadedState(state);

        mockSelectAccountByKey.mockReturnValue(mockAccount);
        mockSelectDeviceButtonRequestsCodes.mockReturnValue([]);
        mockSelectIsDeviceConnected.mockReturnValue(true);
        mockSelectIsDeviceConnectedAndAuthorized.mockReturnValue(false);
        mockSelectDeepCopyOfFormDraft.mockReturnValue(undefined);
        mockSelectFeeLevels.mockReturnValue({
            normal: {
                type: 'final',
                fee: '100',
                feePerByte: '100',
            },
        });
        mockUseFeesManagement.mockReturnValue({
            form: { getValues: mockFormGetValues },
            selectedFeeLevel: 'normal',
            fee: '100',
            isSubmittable: true,
            areFeesLoading: false,
            feeLevels: { normal: { fee: '100' } },
            handleFeeLevelChange: jest.fn(),
            handleCustomFeeSet: jest.fn(),
        });
        mockFetchAndUpdateAccountThunk.mockReturnValue({ type: 'fetch-account' });
    });

    it('returns correct token info for known USDC token', async () => {
        const { result } = await renderUseStellarFeeScreen();

        expect(result.current.tokenName).toBe('USD Coin');
        expect(result.current.issuerDomain).toBe('centre.io');
        expect(result.current.iconContractAddress).toBe(KNOWN_USDC_CONTRACT);
    });

    it('falls back to unknown issuer for unknown token', async () => {
        const { result } = await renderUseStellarFeeScreen({
            ...defaultProps,
            tokenContract: UNKNOWN_TOKEN_CONTRACT,
        });

        expect(result.current.tokenName).toBe('UNKNOWN');
        expect(result.current.issuerDomain).toBe('moduleStellarToken.tokenDetail.unknownIssuer');
        expect(result.current.iconContractAddress).toBeUndefined();
    });

    it('returns insufficientBalanceInfo when balance is insufficient', async () => {
        const lowBalanceAccount = { ...mockAccount, availableBalance: '1' };
        mockSelectAccountByKey.mockReturnValue(lowBalanceAccount);

        const { result } = await renderUseStellarFeeScreen();

        const requiredAmount = BigNumber('100').plus(STELLAR_BASE_RESERVE).toString();

        expect(result.current.insufficientBalanceInfo).toEqual({
            required: requiredAmount,
            available: '1',
        });
    });

    it('returns null for insufficientBalanceInfo in deactivation mode', async () => {
        const lowBalanceAccount = { ...mockAccount, availableBalance: '1' };
        mockSelectAccountByKey.mockReturnValue(lowBalanceAccount);

        const { result } = await renderUseStellarFeeScreen({
            ...defaultProps,
            mode: 'deactivation',
        });

        expect(result.current.insufficientBalanceInfo).toBeNull();
    });

    it('handleCancel closes sheet, navigates back, and clears submitting state', async () => {
        const { result } = await renderUseStellarFeeScreen();

        await act(() => {
            result.current.handleReviewAndSign();
        });
        expect(result.current.isSubmitting).toBe(true);

        await act(() => {
            result.current.handleCancel();
        });

        expect(result.current.isSubmitting).toBe(false);
        expect(mockCloseSheet).toHaveBeenCalledTimes(1);
        expect(mockGoBack).toHaveBeenCalledTimes(1);
    });

    it('navigates to device connection guard and sets submitting state', async () => {
        const { result } = await renderUseStellarFeeScreen();

        await act(() => {
            result.current.handleReviewAndSign();
        });

        expect(result.current.isSubmitting).toBe(true);
        expect(mockNavigate).toHaveBeenCalledWith(
            RootStackRoutes.AuthorizeDeviceStack,
            expect.objectContaining({
                screen: AuthorizeDeviceStackRoutes.DeviceConnectionGuard,
            }),
        );
    });

    it('clears a pending review if the user dismisses the connection screen', async () => {
        mockSelectIsDeviceConnectedAndAuthorized.mockReturnValue(true);
        mockSelectIsDeviceConnected.mockReturnValue(false);
        const { result } = await renderUseStellarFeeScreen();

        await act(() => result.current.handleReviewAndSign());
        await act(() => triggerFocusEffect());

        expect(mockThunkAction).not.toHaveBeenCalled();
        expect(result.current.isSubmitting).toBe(false);
    });

    it.each([
        ['activation', mockThunkAction],
        ['deactivation', jest.requireMock('@suite-common/wallet-core').deactivateStellarTokenThunk],
    ] as const)('submits the correct transaction for %s on focus', async (mode, thunk) => {
        mockSelectIsDeviceConnectedAndAuthorized.mockReturnValue(true);
        thunk.mockImplementation(() => () => Promise.resolve(createFulfilledResult()));

        const { result } = await renderUseStellarFeeScreen({ ...defaultProps, mode });

        await act(() => {
            result.current.handleReviewAndSign();
        });

        await act(async () => {
            triggerFocusEffect();
            await Promise.resolve();
        });

        expect(thunk).toHaveBeenCalledWith({
            account: mockAccount,
            signingSignal: expect.any(AbortSignal),
            contractAddress: KNOWN_USDC_CONTRACT,
            selectedFee: 'normal',
            customFeePerUnit: undefined,
        });
        expect(mockFetchAndUpdateAccountThunk).toHaveBeenCalledWith({
            accountKey,
        });
        expect(mockOnSuccess).toHaveBeenCalledTimes(1);
    });

    it('passes custom fee per unit when selectedFeeLevel is custom', async () => {
        mockSelectIsDeviceConnectedAndAuthorized.mockReturnValue(true);
        mockFormGetValues.mockReturnValue('123');
        mockUseFeesManagement.mockReturnValue({
            form: { getValues: mockFormGetValues },
            selectedFeeLevel: 'custom',
            fee: '100',
            isSubmittable: true,
            areFeesLoading: false,
            feeLevels: { normal: { fee: '100' } },
            handleFeeLevelChange: jest.fn(),
            handleCustomFeeSet: jest.fn(),
        });
        mockThunkAction.mockImplementation(() => () => Promise.resolve(createFulfilledResult()));

        const { result } = await renderUseStellarFeeScreen();

        await act(() => {
            result.current.handleReviewAndSign();
        });

        await act(async () => {
            triggerFocusEffect();
            await Promise.resolve();
        });

        expect(mockThunkAction).toHaveBeenCalledWith(
            expect.objectContaining({
                selectedFee: 'custom',
                customFeePerUnit: '123',
            }),
        );
    });

    const startSigning = async () => {
        const deferred =
            createDeferred<
                ReturnType<typeof createFulfilledResult | typeof createRejectedResult>
            >();
        mockSelectIsDeviceConnectedAndAuthorized.mockReturnValue(true);
        mockThunkAction.mockImplementation(() => () => deferred.promise);

        const { result, unmount } = await renderUseStellarFeeScreen();
        await act(() => result.current.handleReviewAndSign());
        await act(() => triggerFocusEffect());

        const finishSigning = async (outcome: string) => {
            await act(async () => {
                deferred.resolve(
                    outcome === 'submitted'
                        ? createFulfilledResult()
                        : createRejectedResult({ error: outcome }),
                );
                await deferred.promise;
            });
        };

        return { unmount, finishSigning };
    };

    it('cancels signing as soon as the screen is being removed', async () => {
        await startSigning();
        const onBeforeRemove = mockAddListener.mock.calls
            .filter(([event]) => event === 'beforeRemove')
            .at(-1)?.[1];
        onBeforeRemove?.({ data: { action: { type: 'GO_BACK' } } });

        expect(mockThunkAction).toHaveBeenCalledWith(
            expect.objectContaining({
                signingSignal: expect.objectContaining({ aborted: true }),
            }),
        );
    });

    it('explains a disconnect even when the navigation reset unmounted the review first', async () => {
        const { unmount, finishSigning } = await startSigning();
        await unmount();
        await finishSigning('device-disconnected');

        expect(mockShowAlert).toHaveBeenCalledWith({
            title: 'moduleDeviceOnboarding.deviceDisconnectedAlert.title',
            description: 'moduleDeviceOnboarding.deviceDisconnectedAlert.description',
            primaryButtonTitle: 'OK',
        });
        expect(mockOnSuccess).not.toHaveBeenCalled();
    });

    it.each(['signing-cancelled', 'submitted'])(
        'leaving review while the token change is pending (%s)',
        async outcome => {
            const { unmount, finishSigning } = await startSigning();
            await unmount();

            expect(mockThunkAction).toHaveBeenCalledWith(
                expect.objectContaining({
                    signingSignal: expect.objectContaining({ aborted: true }),
                }),
            );

            await finishSigning(outcome);
            expect(mockFetchAndUpdateAccountThunk).toHaveBeenCalledTimes(
                outcome === 'submitted' ? 1 : 0,
            );
            expect(mockShowAlert).not.toHaveBeenCalled();
            expect(mockOnSuccess).not.toHaveBeenCalled();
        },
    );

    it('shows alert when sign flow is rejected', async () => {
        mockSelectIsDeviceConnectedAndAuthorized.mockReturnValue(true);
        mockThunkAction.mockImplementation(
            () => () => Promise.resolve(createRejectedResult({ message: 'Rejected by device' })),
        );

        const { result } = await renderUseStellarFeeScreen();

        await act(() => {
            result.current.handleReviewAndSign();
        });

        await act(async () => {
            triggerFocusEffect();
            await Promise.resolve();
        });

        expect(mockShowAlert).toHaveBeenCalledWith({
            title: 'moduleStellarToken.networkFee.activationFailed',
            description: 'Rejected by device',
            primaryButtonTitle: 'OK',
        });
        expect(mockOnSuccess).not.toHaveBeenCalled();
    });

    it('shows and hides confirm on Trezor sheet based on button requests', async () => {
        const deferred = createDeferred<ReturnType<typeof createFulfilledResult>>();
        mockSelectIsDeviceConnectedAndAuthorized.mockReturnValue(true);
        mockSelectDeviceButtonRequestsCodes.mockReturnValue(['button-request']);
        mockThunkAction.mockImplementation(() => () => deferred.promise);

        const { result, rerender } = await renderUseStellarFeeScreen();

        await act(() => {
            result.current.handleReviewAndSign();
        });

        await act(() => {
            triggerFocusEffect();
        });

        await waitFor(() => expect(mockRevealConfirmOnTrezorSheet).toHaveBeenCalledTimes(1));

        mockSelectDeviceButtonRequestsCodes.mockReturnValue([]);
        await rerender(defaultProps);

        await waitFor(() => expect(mockCloseSheet).toHaveBeenCalledTimes(1));

        deferred.resolve(createFulfilledResult());
        await act(async () => {
            await deferred.promise;
        });
    });
});
