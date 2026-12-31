import '@suite-common/test-utils/globalOverrides';

import { type PropsWithChildren, act, useEffect, useState } from 'react';
import { type DeepPartial } from 'react-hook-form';

import { waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { selectFullSelectedAccount } from '@suite/account';
import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { debugInitialState } from '@suite/debug';
import { closeModal, openModal } from '@suite/modal';
import { type SuiteRouterHistoryDep } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { suiteSettingsInitialState } from '@suite/settings';
import { mockAddressValidator, mockGetNamedAddressSupport } from '@suite-common/address/mocks';
import { type GetDebugSettingsDep } from '@suite-common/connect-init';
import { mockGetDebugSettings } from '@suite-common/connect-init/mocks';
import { type StakingDep } from '@suite-common/earn-staking';
import { mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type AddressValidatorDep,
    type GetAccountSyncIntervalDep,
    type GetNamedAddressSupportDep,
    type NetworkModuleRepositoryDep,
    type SignTransactionDep,
    createNetworkModuleRepository,
    createSignTransaction,
    networksActions,
    networksReducer,
} from '@suite-common/networks';
import {
    mockGetAccountSyncInterval,
    mockNetworkIcon,
    mockNetworkMetadata,
    mockNetworkModule,
    mockNetworkModuleRepository,
} from '@suite-common/networks/mocks';
import { type MigrateSuiteSyncLabelsForRbfTransactionDep } from '@suite-common/suite-rbf-labels-migrations-types';
import { mockMigrateSuiteSyncLabelsForRbfTransaction } from '@suite-common/suite-rbf-labels-migrations-types/mocks';
import { mockSuiteSync } from '@suite-common/suite-sync/mocks';
import { type SuiteSyncDep } from '@suite-common/suite-sync-types';
import { type GetIsWindowVisibleDep, type OnModalCancelDep } from '@suite-common/suite-types';
import { mockGetIsWindowVisible } from '@suite-common/suite-types/mocks';
import {
    createTestCompositionRoot,
    filterThunkActionTypes,
    initPreloadedState,
    testMocks,
} from '@suite-common/test-utils';
import { DEFAULT_PAYMENT, DEFAULT_VALUES } from '@suite-common/wallet-constants';
import {
    type SendState,
    selectIsSendFormSigning,
    selectSendFormAttemptId,
    selectSendPrecomposedTx,
    sendFormActions,
} from '@suite-common/wallet-core';
import {
    type Account,
    type FormState,
    type GetTradedAccountKeysDep,
    type SelectedAccountLoaded,
} from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys } from '@suite-common/wallet-types/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type PROTO } from '@trezor/connect';
import { createBitcoinSuiteCommonNetworkModule } from '@trezor/network-bitcoin-suite-common';
import { createEthereumSuiteCommonNetworkModule } from '@trezor/network-ethereum-suite-common';
import {
    type PrecomposedTransactionFinal,
    asProtocol,
} from '@trezor/network-module-suite-common-types';
import { createRippleSuiteCommonNetworkModule } from '@trezor/network-ripple-suite-common';
import { type WithServices } from '@trezor/redux-utils';
import { createDeferred } from '@trezor/utils';

import { signAndPushSendFormTransactionThunk } from '#src/actions/wallet/send/sendFormThunks';
import { type ProtocolState } from '#src/reducers/suite/protocolState';
import { createTestNetworkSuiteCommonModuleApi } from '#src/support/test-utils/createTestNetworkSuiteCommonModuleApi';
import {
    type UserAction,
    actionSequence,
    findByTestId,
    renderHookWithProviders,
    renderWithProviders,
    waitForLoader,
    waitForRender,
} from '#src/support/test-utils/hooksHelper';
import { type SendContextValues } from '#src/types/wallet/sendForm';

import * as fixtures from './__fixtures__/useSendForm';
import { useSendForm, useSendFormContext } from './useSendForm';
import { type MockSuiteState } from '../../../mocks/mockInitialAppState';
import { SendForm } from '../../views/wallet/send/SendForm';
import { useSelector } from '../suite/useSelector';

const SendFormWrapper = ({ children }: PropsWithChildren) => {
    const selectedAccount = useSelector(selectFullSelectedAccount);

    if (selectedAccount.status !== 'loaded') return null;

    return <SendForm selectedAccount={selectedAccount}>{children}</SendForm>;
};

const networkIcon = mockNetworkIcon();

const TEST_TIMEOUT = 35000;

global.ResizeObserver = class MockedResizeObserver {
    observe = jest.fn();
    unobserve = jest.fn();
    disconnect = jest.fn();
};

// used by `framer-motion` module
global.scrollTo = jest.fn();

// sendFormActions.signTransaction fetch ethereum definitions
jest.mock('cross-fetch', () => ({
    __esModule: true,
    default: () => Promise.resolve({ ok: false }),
}));

// !!! Must be a stable reference, else it will break some hooks / memoization and causes inf. re-renders
const translationStringMock = (id: string) => id;

jest.mock('@suite/intl', () => ({
    ...jest.requireActual('@suite/intl'),
    Translation: ({ id }: any) => id,
    useTranslation: () => ({ translationString: translationStringMock }),
}));

jest.mock('@suite-common/tx-simulation', () => ({}));

interface Args {
    send?: Partial<SendState>;
    fees?: any;
    selectedAccount?: any;
    coinjoin?: any;
    transactions?: any;
    bitcoinAmountUnit?: PROTO.AmountUnit;
    protocol?: Partial<ProtocolState>;
}

const TrezorConnect = testMocks.getTrezorConnectMock();
type SendFormTestServices = SuiteRouterHistoryDep &
    DesktopAnalyticsDep &
    GetDebugSettingsDep &
    GetIsWindowVisibleDep &
    GetTradedAccountKeysDep &
    MigrateSuiteSyncLabelsForRbfTransactionDep &
    StakingDep &
    SuiteSyncDep & {
        networks: AddressValidatorDep &
            GetAccountSyncIntervalDep &
            GetNamedAddressSupportDep &
            NetworkModuleRepositoryDep &
            SignTransactionDep;
    };

const extraServices = {
    suiteRouterHistory: mockSuiteRouterHistory(),
    analytics: mockDesktopAnalytics(),
    getDebugSettings: mockGetDebugSettings(),
    getIsWindowVisible: mockGetIsWindowVisible(),
    getTradedAccountKeys: mockGetTradedAccountKeys(),
    migrateSuiteSyncLabelsForRbfTransaction: mockMigrateSuiteSyncLabelsForRbfTransaction(),
    networks: {
        addressValidator: mockAddressValidator({
            isAddressValid: (_symbol, address) =>
                address !== '' && address !== 'X' && address !== 'FOO',
        }),
        getAccountSyncInterval: mockGetAccountSyncInterval(),
        getNamedAddressSupport: mockGetNamedAddressSupport(),
        networkModuleRepository: mockNetworkModuleRepository({ get: () => mockNetworkModule() }),
    },
    staking: mockStakingServices(),
    suiteSync: mockSuiteSync(),
};
const extraActions: OnModalCancelDep = { onModalCancel: closeModal };

type SendFormTestDeps = WithServices<SendFormTestServices> & { actions: OnModalCancelDep };

type SendFormTestState = MockSuiteState & { wallet: { selectedAccount: SelectedAccountLoaded } };

const createTestServices = ({
    send,
    fees,
    selectedAccount,
    coinjoin,
    transactions,
    bitcoinAmountUnit,
    protocol,
}: Args = {}) => {
    const rootReducer = fixtures.getRootReducer(selectedAccount, fees);

    const preloadedState = initPreloadedState({
        rootReducer,
        partialState: {
            networks: networksReducer(null, networksActions.setNetworks([mockNetworkMetadata.btc])),
            wallet: {
                send,
                coinjoin,
                ...(transactions ? { transactions: { transactions } } : {}),
                settings: { bitcoinAmountUnit, enabledNetworks: ['thod'] },
            },
            suiteSettings: { ...suiteSettingsInitialState, language: 'en' },
            debug: debugInitialState,
            router: { route: { name: 'wallet-send' } },
            ...(protocol ? { protocol } : {}),
        },
    });

    return createTestCompositionRoot<SendFormTestDeps, SendFormTestState>({
        extra: { actions: extraActions },
        reducer: rootReducer,
        preloadedState,
        // NOTE: this action contains `decision` callback which is not serializable
        serializableCheck: {
            ignoredActions: ['@modal/open-user-context'],
            ignoredPaths: [/^modal\./],
        },
        services: store => {
            const networkModuleDeps = createTestNetworkSuiteCommonModuleApi(store, {
                getTrezorConnect: () => TrezorConnect,
                getTrezorBlockchain: () => TrezorBlockchain,
            });
            const signTransaction = createSignTransaction({
                networkModuleRepository: createNetworkModuleRepository({
                    networkModules: [
                        createBitcoinSuiteCommonNetworkModule(networkModuleDeps),
                        createEthereumSuiteCommonNetworkModule(networkModuleDeps),
                        createRippleSuiteCommonNetworkModule(networkModuleDeps),
                    ],
                }),
            });

            return {
                ...extraServices,
                networks: {
                    ...extraServices.networks,
                    signTransaction,
                },
            };
        },
    }).services;
};

interface TestCallback {
    getContextValues?: () => SendContextValues;
}
type ComponentProps = { callback: TestCallback };

// component rendered inside of SendFormWrapper
// callback prop is an object passed from single test case
// getContextValues returns actual state of SendFormContext
const Component = ({ callback }: ComponentProps) => {
    const values = useSendFormContext();
    // eslint-disable-next-line react-hooks/immutability
    callback.getContextValues = () => values;

    // NOTE: rendering briefly explanation:
    // sendForm.state.isLoading field is updated **BEFORE** last render of react-hook-form
    // results are verified **BEFORE** components are finally rerendered.
    // force additional re-render here (using state update) before removing loader from the view
    const [loading, setLoading] = useState(false);
    useEffect(() => {
        setLoading(values.isLoading);
    }, [loading, values.isLoading]);

    return loading ? <div>Loading</div> : null;
};

interface Result {
    composeTransactionCalls?: number;
    composeTransactionParams?: any; // partial @trezor/connect params
    solanaComposeTransactionCalls?: number;
    estimateFeeCalls?: number; // used in ETH
    estimateFeeParams?: any; // partial @trezor/connect params
    getAccountInfoCalls?: number; // used in XRP
    getAccountInfoParams?: any; // partial @trezor/connect params
    composedLevels?: any; // partial PrecomposedLevel
    formValues?: DeepPartial<FormState>;
    errors?: any; // partial SendContextValues['errors']
}

// common validation method
// it's called on every action in action sequence
const actionCallback = (
    { getContextValues }: TestCallback,
    { result }: Partial<UserAction<Result>>,
) => {
    if (!result || !getContextValues) return;

    // validate number of calls to '@trezor/connect'
    if (typeof result.composeTransactionCalls === 'number') {
        expect(TrezorConnect.composeTransaction).toHaveBeenCalledTimes(
            result.composeTransactionCalls,
        );
    }
    if (typeof result.solanaComposeTransactionCalls === 'number') {
        expect(TrezorConnect.solanaComposeTransaction).toHaveBeenCalledTimes(
            result.solanaComposeTransactionCalls,
        );
    }
    if (typeof result.estimateFeeCalls === 'number') {
        expect(TrezorBlockchain.estimateFee).toHaveBeenCalledTimes(result.estimateFeeCalls);
    }
    if (typeof result.getAccountInfoCalls === 'number') {
        expect(TrezorBlockchain.getAccountInfo).toHaveBeenCalledTimes(result.getAccountInfoCalls);
    }

    // validate '@trezor/connect' params
    if (result.composeTransactionParams) {
        const composeTransactionCallsLength = TrezorConnect.composeTransaction.mock.calls.length;
        const composeTransactionsParams =
            TrezorConnect.composeTransaction.mock.calls[composeTransactionCallsLength - 1]?.[0];

        expect(composeTransactionsParams).toMatchObject(result.composeTransactionParams);
    }
    if (result.estimateFeeParams) {
        expect(TrezorBlockchain.estimateFee).toHaveBeenLastCalledWith(
            expect.objectContaining(result.estimateFeeParams),
        );
    }
    if (result.getAccountInfoParams) {
        expect(TrezorBlockchain.getAccountInfo).toHaveBeenLastCalledWith(
            expect.objectContaining(result.getAccountInfoParams),
        );
    }

    const {
        composedLevels,
        getValues,
        formState: { errors },
    } = getContextValues();

    // validate composedLevels object
    if (Object.prototype.hasOwnProperty.call(result, 'composedLevels')) {
        if (result.composedLevels && composedLevels) {
            Object.keys(result.composedLevels).forEach(key => {
                const expectedLevel = result.composedLevels[key];
                const level = composedLevels[key];
                if (expectedLevel) {
                    expect(level).toMatchObject(expectedLevel);
                } else {
                    expect(level).toBe(undefined);
                }
            });
            // expect(composedLevels).toMatchObject(result.composedLevels);
        } else {
            expect(composedLevels).toBe(undefined);
        }
    }

    // validate form values
    if (result.formValues) {
        expect(getValues()).toMatchObject(result.formValues);
    }

    // validate errors
    if (result.errors) {
        // expect(errors).toMatchObject(result.errors);
        Object.keys(result.errors).forEach(key => {
            const expectedError = result.errors[key];
            // @ts-expect-error key: string
            const error = errors[key];
            if (expectedError) {
                expect(error).toMatchObject(expectedError);
            } else {
                expect(error).toBe(undefined);
            }
        });
    }
};

const waitForOutputsRender = (timeout = 200) =>
    waitFor(() => findByTestId(/^outputs\.[0-9]+\.address$/), { timeout });

describe('useSendForm hook', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it(
        'fills label from protocol uri into send output',
        async () => {
            const protocolAddress = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT';
            const protocolAmount = '0.1';
            const protocolLabel = 'Trezor donation';
            const services = createTestServices({
                protocol: {
                    sendForm: {
                        shouldFill: true,
                        scheme: asProtocol('bitcoin'),
                        address: protocolAddress,
                        amount: protocolAmount,
                        label: protocolLabel,
                    },
                },
            });
            const state = services.store.getState();
            const { result, unmount } = renderHookWithProviders(services, () =>
                useSendForm({
                    selectedAccount: state.wallet.selectedAccount,
                    localCurrency: 'usd',
                    fees: state.wallet.fees,
                    online: true,
                    metadataEnabled: false,
                }),
            );

            await waitFor(() => {
                expect(result.current.getValues()).toMatchObject({
                    outputs: [
                        {
                            address: protocolAddress,
                            amount: protocolAmount,
                            label: protocolLabel,
                        },
                    ],
                });
            });

            unmount();
        },
        TEST_TIMEOUT,
    );

    fixtures.addingOutputs.forEach(f => {
        it(
            f.description,
            async () => {
                const services = createTestServices(f.store);
                const callback: TestCallback = {};
                const { unmount } = renderWithProviders(
                    { ...services, networks: { ...services.networks, networkIcon } },
                    <SendFormWrapper>
                        <Component callback={callback} />
                    </SendFormWrapper>,
                );
                // wait for first render
                await waitForLoader();
                const renderedOutputs = await waitForOutputsRender();

                if (!callback.getContextValues) throw Error('callback.getContextValues missing');

                // check HTML elements after first render
                expect(renderedOutputs.length).toBe(f.initial.outputs.length);
                expect(callback.getContextValues().getValues()).toMatchObject(f.initial);

                await actionSequence(f.actions, a => {
                    // check rendered HTML elements (Output.address input)
                    expect(findByTestId(/^outputs\.[0-9]+\.address$/).length).toBe(
                        a.result.formValues.outputs.length,
                    );
                    // validate action result
                    actionCallback(callback, a);
                });

                unmount();
            },
            TEST_TIMEOUT,
        );
    });

    fixtures.setMax.forEach(f => {
        // Add conditional test execution
        if (f.skip) return;

        it(
            f.description,
            async () => {
                testMocks.setTrezorConnectFixtures(f.connect);
                const services = createTestServices(f.store);
                const callback: TestCallback = {};
                const { unmount } = renderWithProviders(
                    { ...services, networks: { ...services.networks, networkIcon } },
                    <SendFormWrapper>
                        <Component callback={callback} />
                    </SendFormWrapper>,
                );
                // wait for first render
                await waitForLoader();
                await waitForOutputsRender();

                // execute user actions sequence
                if (f.actions) {
                    await actionSequence(f.actions, a => actionCallback(callback, a));
                }

                // validate finalResult
                actionCallback(callback, { result: f.finalResult });

                unmount();
            },
            TEST_TIMEOUT,
        );
    });

    fixtures.composeDebouncedTransaction.forEach(f => {
        // Add conditional test execution
        const testFn = f.skip ? it.skip : it;
        testFn(
            f.description,
            async () => {
                testMocks.setTrezorConnectFixtures(f.connect);
                const services = createTestServices();
                const callback: TestCallback = {};
                const { unmount } = renderWithProviders(
                    { ...services, networks: { ...services.networks, networkIcon } },
                    <SendFormWrapper>
                        <Component callback={callback} />
                    </SendFormWrapper>,
                );
                await waitFor(() => findByTestId(/outputs\.[0-9]+\.address/));
                // execute user actions sequence
                if (f.actions) {
                    await actionSequence(f.actions, a => actionCallback(callback, a));
                }

                // validate finalResult
                actionCallback(callback, { result: f.finalResult });

                unmount();
            },
            TEST_TIMEOUT,
        );
    });

    fixtures.signAndPush.forEach(f => {
        it(
            f.description,
            async () => {
                testMocks.setTrezorConnectFixtures(f.connect);
                const services = createTestServices(f.store);
                const { subscribe, getActions } = services.store;
                const callback: TestCallback = {};
                const { unmount } = renderWithProviders(
                    { ...services, networks: { ...services.networks, networkIcon } },
                    <SendFormWrapper>
                        <Component callback={callback} />
                    </SendFormWrapper>,
                );

                // wait for first render
                await waitForLoader();
                subscribe(() => {
                    const actions = filterThunkActionTypes(getActions());
                    const lastAction = actions[actions.length - 1];
                    if (
                        openModal.match(lastAction) &&
                        lastAction.payload.type === 'review-transaction' &&
                        'decision' in lastAction.payload &&
                        lastAction.payload.decision
                    ) {
                        lastAction.payload.decision.resolve(true); // always resolve push tx request
                    }
                });

                await actionSequence([{ type: 'click', element: '@send/review-button' }], () => {
                    const actions = getActions();
                    f.result.actions.forEach((action: any) => {
                        expect(actions.find(a => a.type === action.type)).toMatchObject(action);
                    });
                    actionCallback(callback, { result: f.result });
                });

                unmount();
            },
            TEST_TIMEOUT,
        );
    });

    describe('review', () => {
        const renderEthereumForm = async (draft?: Partial<FormState>) => {
            const services = createTestServices({
                selectedAccount: fixtures.ETH_ACCOUNT,
                send: { drafts: fixtures.getDraft(draft) },
            });
            const callback: TestCallback = {};
            const openForm = async () => {
                const { unmount } = renderWithProviders(
                    { ...services, networks: { ...services.networks, networkIcon } },
                    <SendFormWrapper>
                        <Component callback={callback} />
                    </SendFormWrapper>,
                );
                await waitFor(() =>
                    expect(callback.getContextValues?.().composedLevels).toBeDefined(),
                );

                return unmount;
            };
            const unmount = await openForm();
            const nonce = createDeferred<any>();
            jest.mocked(TrezorBlockchain.getAccountInfo).mockReturnValueOnce(nonce.promise);
            const resolveNonce = () =>
                act(() => {
                    nonce.resolve({ success: false, error: {} });

                    return nonce.promise;
                });
            const reviewButton = () => findByTestId('@send/review-button');

            return { callback, services, openForm, unmount, resolveNonce, reviewButton };
        };

        it.each(['edited', 'opened again and edited'])(
            'signs only the values from the moment it was opened when the form is %s',
            async change => {
                const { callback, services, openForm, unmount, resolveNonce, reviewButton } =
                    await renderEthereumForm();
                await userEvent.click(reviewButton());
                if (change !== 'edited') {
                    unmount();
                    await openForm();
                }

                const { setValue, composeTransaction } = callback.getContextValues!();
                act(() => setValue('outputs.0.amount', '2'));
                await act(() => composeTransaction('outputs.0.amount'));
                await userEvent.click(reviewButton());
                await resolveNonce();

                await waitFor(() =>
                    expect(TrezorConnect.ethereumSignTransaction).toHaveBeenCalledTimes(1),
                );
                expect(TrezorConnect.ethereumSignTransaction).toHaveBeenCalledWith(
                    expect.objectContaining({
                        transaction: expect.objectContaining({ value: '0xde0b6b3a7640000' }), // 1 ETH
                    }),
                );
                expect(
                    services.store.getState().wallet.send.precomposedForm?.outputs[0]?.amount,
                ).toBe('1');
            },
            TEST_TIMEOUT,
        );

        it(
            'signs only once when it is opened twice at the same moment',
            async () => {
                const { callback, unmount, resolveNonce, reviewButton } =
                    await renderEthereumForm();
                const { signTransaction } = callback.getContextValues!();
                act(() => {
                    signTransaction();
                    signTransaction();
                });
                await resolveNonce();

                await waitFor(() => expect(reviewButton()).toBeEnabled());
                expect(TrezorConnect.ethereumSignTransaction).toHaveBeenCalledTimes(1);
                unmount();
            },
            TEST_TIMEOUT,
        );

        it.each(['Failure_ActionCancelled', 'Failure_DataError'])(
            'can be opened again after %s',
            async code => {
                jest.mocked(TrezorConnect.ethereumSignTransaction).mockResolvedValueOnce({
                    success: false,
                    error: { code, message: code },
                } as any);
                const { unmount, resolveNonce, reviewButton } = await renderEthereumForm();
                await userEvent.click(reviewButton());
                expect(reviewButton()).toBeDisabled();
                await resolveNonce();

                await waitFor(() => expect(reviewButton()).toBeEnabled());
                await userEvent.click(reviewButton());
                await waitFor(() =>
                    expect(TrezorConnect.ethereumSignTransaction).toHaveBeenCalledTimes(2),
                );
                unmount();
            },
            TEST_TIMEOUT,
        );

        it(
            'can be opened again after an unexpected error',
            async () => {
                const fetchDefinition = jest
                    .spyOn(global, 'fetch')
                    .mockImplementationOnce(() => {
                        throw new Error('unexpected');
                    })
                    .mockResolvedValue({ ok: false } as Response);
                const { callback, unmount, resolveNonce, reviewButton } = await renderEthereumForm({
                    outputs: [
                        { ...DEFAULT_PAYMENT, address: '0xABCD', token: '0xABCD', amount: '0.001' },
                    ],
                });
                const { signTransaction } = callback.getContextValues!();
                await act(() =>
                    expect(signTransaction()).rejects.toMatchObject({ message: 'unexpected' }),
                );
                await userEvent.click(reviewButton());
                await resolveNonce();

                await waitFor(() =>
                    expect(TrezorConnect.ethereumSignTransaction).toHaveBeenCalledTimes(1),
                );
                unmount();
                fetchDefinition.mockRestore();
            },
            TEST_TIMEOUT,
        );
    });

    describe('payment left while it waits for', () => {
        const FIRST = '0x1111111111111111111111111111111111111111';
        const SECOND = '0x2222222222222222222222222222222222222222';
        const { account } = fixtures.ETH_ACCOUNT;
        const token = account?.tokens?.[0];

        const createPayments = () => {
            const { store } = createTestServices({ selectedAccount: fixtures.ETH_ACCOUNT });
            // The first payment sends a token, so that it waits for the token definition too.
            const pay = (address: string, attemptId?: string) =>
                store.dispatch(
                    signAndPushSendFormTransactionThunk({
                        formState: {
                            ...DEFAULT_VALUES,
                            options: ['broadcast'],
                            selectedUtxos: [],
                            outputs: [{ ...DEFAULT_PAYMENT, address, amount: '1' }],
                        },
                        precomposedTransaction: {
                            type: 'final',
                            inputs: [],
                            outputs: [],
                            outputsPermutation: [],
                            fee: '1',
                            totalSpent: '1',
                            feePerByte: '1',
                            feeLimit: '21000',
                            bytes: 0,
                            token: address === FIRST ? token : undefined,
                        } as PrecomposedTransactionFinal,
                        selectedAccount: account as Account,
                        attemptId,
                    }),
                );
            const getDecision = () => {
                const { modal } = store.getState();

                return 'payload' in modal && modal.payload.type === 'review-transaction'
                    ? modal.payload.decision
                    : undefined;
            };

            return { store, pay, getDecision };
        };

        const signOnTrezor = jest.mocked(TrezorConnect.ethereumSignTransaction);
        const signByDefault = signOnTrezor.getMockImplementation();
        beforeEach(() => {
            signOnTrezor.mockImplementation(({ transaction }: any) =>
                Promise.resolve({
                    success: true,
                    payload: { serializedTx: transaction.to },
                } as any),
            );
        });
        afterEach(() => {
            signOnTrezor.mockImplementation(signByDefault);
        });

        it.each([
            {
                step: 'the token definition',
                hold: (answer: Promise<any>) =>
                    jest.spyOn(global, 'fetch').mockReturnValueOnce(answer),
                answer: { ok: false },
                isSigning: true,
            },
            {
                step: 'the nonce',
                hold: (answer: Promise<any>) =>
                    jest.mocked(TrezorBlockchain.getAccountInfo).mockReturnValueOnce(answer),
                answer: { success: false, error: {} },
                isSigning: true,
            },
            {
                step: 'the Trezor',
                hold: (answer: Promise<any>) => signOnTrezor.mockReturnValueOnce(answer),
                answer: { success: true, payload: { serializedTx: 'first' } },
                isSigning: true,
            },
            { step: 'the confirmation' },
            {
                step: 'the broadcast',
                hold: (answer: Promise<any>) =>
                    jest.mocked(TrezorBlockchain.pushTransaction).mockReturnValueOnce(answer),
                answer: { success: true, payload: { txid: 'first' } },
                sent: [token?.contract],
            },
        ])('$step', async ({ step, hold, answer, isSigning = false, sent = [] }) => {
            const { store, pay, getDecision } = createPayments();
            const waiting = createDeferred<any>();
            hold?.(waiting.promise);
            pay(FIRST);
            await waitForRender();
            const firstDecision = getDecision();
            if (step === 'the broadcast') firstDecision?.resolve(true);
            await waitForRender();

            store.dispatch(sendFormActions.dispose()); // the account is left
            const startSecond = () => {
                store.dispatch(sendFormActions.startAttempt('second'));

                return selectSendFormAttemptId(store.getState()) === 'second';
            };
            // The buttons are disabled while the first payment can still get to the Trezor.
            expect(selectIsSendFormSigning(store.getState())).toBe(isSigning);
            expect(startSecond()).toBe(!isSigning);

            waiting.resolve(answer);
            firstDecision?.resolve(true);
            await waitForRender();
            expect(selectIsSendFormSigning(store.getState())).toBe(false);
            expect(selectSendPrecomposedTx(store.getState())).toBeUndefined();
            expect(getDecision()).toBe(firstDecision);
            if (isSigning) expect(startSecond()).toBe(true);

            pay(SECOND, 'second'); // its fee is ready
            await waitFor(() => expect(getDecision()).not.toBe(firstDecision));
            const { precomposedForm, serializedTx } = store.getState().wallet.send;
            expect(precomposedForm?.outputs[0]?.address).toBe(SECOND);
            expect(serializedTx?.tx).toBe(SECOND);
            getDecision()?.resolve(true);
            await waitFor(() =>
                expect(
                    jest.mocked(TrezorBlockchain.pushTransaction).mock.calls.map(([{ tx }]) => tx),
                ).toEqual([...sent, SECOND]),
            );
        });

        it('ignores a successful signature returned after retry was requested', async () => {
            const { store, pay, getDecision } = createPayments();
            const sign = signOnTrezor.getMockImplementation()!;
            store.dispatch(sendFormActions.startAttempt('first'));
            signOnTrezor.mockImplementationOnce(params => {
                store.dispatch(
                    sendFormActions.requestRetry({ attemptId: 'first', retryId: 'retry' }),
                );

                return sign(params);
            });

            await pay(SECOND, 'first');

            expect(getDecision()).toBeUndefined();
            expect(store.getState().wallet.send.serializedTx).toBeUndefined();
            expect(selectSendFormAttemptId(store.getState())).toBe('retry');
            expect(selectIsSendFormSigning(store.getState())).toBe(false);
            expect(TrezorBlockchain.pushTransaction).not.toHaveBeenCalled();
        });

        it('the trade to be prepared', async () => {
            const { store, pay } = createPayments();
            store.dispatch(sendFormActions.startAttempt('left'));
            store.dispatch(sendFormActions.dispose());
            await pay(FIRST, 'left');

            expect(signOnTrezor).not.toHaveBeenCalled();
            expect(selectSendPrecomposedTx(store.getState())).toBeUndefined();
        });
    });

    fixtures.feeChange.forEach(f => {
        // Add conditional test execution
        const testFn = f.skip ? it.skip : it;
        testFn(
            `changeFee: ${f.description}`,
            async () => {
                testMocks.setTrezorConnectFixtures(f.connect);

                const services = createTestServices(f.store as Args);
                const callback: TestCallback = {};
                const { unmount } = renderWithProviders(
                    { ...services, networks: { ...services.networks, networkIcon } },
                    <SendFormWrapper>
                        <Component callback={callback} />
                    </SendFormWrapper>,
                );

                // wait for first render
                await waitForLoader();
                await waitForOutputsRender();

                // execute user actions sequence
                await actionSequence(f.actionSequence, a => actionCallback(callback, a));

                // validate finalResult
                actionCallback(callback, { result: f.finalResult });

                unmount();
            },
            TEST_TIMEOUT,
        );
    });

    fixtures.amountUnitChange.forEach(f => {
        it(
            f.description,
            async () => {
                testMocks.setTrezorConnectFixtures(f.connect);
                const services = createTestServices(f.store);
                const callback: TestCallback = {};

                const { unmount } = renderWithProviders(
                    { ...services, networks: { ...services.networks, networkIcon } },
                    <SendFormWrapper>
                        <Component callback={callback} />
                    </SendFormWrapper>,
                );

                // wait for first render
                await waitForLoader();
                await waitForOutputsRender();

                // execute user actions sequence
                await actionSequence(f.actions, a => actionCallback(callback, a));

                // validate finalResult
                actionCallback(callback, { result: f.finalResult });

                unmount();
            },
            TEST_TIMEOUT,
        );
    });
});
