import '@suite-common/test-utils/globalOverrides';

import { type PropsWithChildren, useEffect, useState } from 'react';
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
    type GetNamedAddressSupportDep,
    type NetworkModuleRepositoryDep,
    type SignTransactionDep,
    createNetworkModuleRepository,
    createSignTransaction,
    networksActions,
    networksReducer,
} from '@suite-common/networks';
import {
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
import { type SendState } from '@suite-common/wallet-core';
import {
    type FormState,
    type GetTradedAccountKeysDep,
    type SelectedAccountLoaded,
} from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys } from '@suite-common/wallet-types/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type PROTO } from '@trezor/connect';
import { createBitcoinSuiteCommonNetworkModule } from '@trezor/network-bitcoin-suite-common';
import { createEthereumSuiteCommonNetworkModule } from '@trezor/network-ethereum-suite-common';
import { asProtocol } from '@trezor/network-module-suite-common-types';
import { createRippleSuiteCommonNetworkModule } from '@trezor/network-ripple-suite-common';
import { type WithServices } from '@trezor/redux-utils';

import { type ProtocolState } from '#src/reducers/suite/protocolState';
import { createTestNetworkSuiteCommonModuleApi } from '#src/support/test-utils/createTestNetworkSuiteCommonModuleApi';
import {
    type UserAction,
    actionSequence,
    findByTestId,
    renderHookWithProviders,
    renderWithProviders,
    waitForLoader,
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

// Missing in jsdom, read by the transfer URI parser.
Object.defineProperty(URLSearchParams.prototype, 'size', {
    configurable: true,
    get() {
        return [...this].length;
    },
});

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
            networks: networksReducer(
                null,
                networksActions.setNetworks([
                    mockNetworkMetadata.btc,
                    mockNetworkMetadata.ltc,
                    mockNetworkMetadata.ada,
                    mockNetworkMetadata.eth,
                ]),
            ),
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
        serializableCheck: { ignoredActions: ['@modal/open-user-context'] },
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

    // Composes one output like Connect does, for a flat fee and a balance of 100000000000.
    const composeLikeConnect = ({ outputs: [output] }: any) => {
        const isMax = output.type === 'send-max' || output.setMax;
        const amount = isMax ? '99999999000' : output.amount;
        const transaction = {
            type: 'final',
            fee: '1000',
            feePerByte: '1',
            totalSpent: (BigInt(amount) + 1000n).toString(),
            max: isMax ? amount : undefined,
            outputs: [{ address: output.address, amount }],
        };

        return { success: true, payload: [transaction] };
    };

    type ScanWithSendMaxParams = { store: Args; uri: string; outputId?: number };

    const scanWithSendMax = async ({ store, uri, outputId = 0 }: ScanWithSendMaxParams) => {
        testMocks.setTrezorConnectFixtures(() => {
            const params =
                TrezorConnect.composeTransaction.mock.lastCall?.[0] ??
                TrezorConnect.cardanoComposeTransaction.mock.lastCall?.[0];

            return params
                ? composeLikeConnect(params)
                : { success: true, payload: { levels: [{}], history: { total: 1 } } };
        });
        const services = createTestServices(store);
        const signTransaction = jest
            .spyOn(services.networks, 'signTransaction')
            .mockResolvedValue({ success: false, error: { message: 'tx-cancelled' } } as any);
        const callback: TestCallback = {};
        const { container, unmount } = renderWithProviders(
            { ...services, networks: { ...services.networks, networkIcon } },
            <SendFormWrapper>
                <Component callback={callback} />
            </SendFormWrapper>,
        );
        await waitForLoader();
        await waitFor(() =>
            expect(callback.getContextValues?.().composedLevels?.normal).toHaveProperty(
                'max',
                expect.any(String),
            ),
        );

        services.store.subscribe(() => {
            const lastAction = services.store.getActions().at(-1);
            if (openModal.match(lastAction) && lastAction.payload.type === 'qr-reader') {
                lastAction.payload.decision.resolve(uri);
            }
        });
        await userEvent.click(container.querySelectorAll('[data-icon="QrCode"]')[outputId]!);

        return { callback, services, signTransaction, unmount };
    };

    it.each(fixtures.scannedAmount)(
        'replaces Send max with the scanned amount of $symbol $token in the form, the review and signing',
        async ({ symbol, token, uri, address, amount, fiat, store }) => {
            const { callback, services, signTransaction, unmount } = await scanWithSendMax({
                store,
                uri,
            });
            await waitFor(() => {
                expect(callback.getContextValues?.().composedLevels?.normal).toMatchObject({
                    outputs: [{ amount }],
                });
                expect(findByTestId('@send/review-button')).toBeEnabled();
            });

            expect(callback.getContextValues?.().getValues()).toMatchObject({
                outputs: [{ address, amount: '0.5', fiat }],
                setMaxOutputId: undefined,
            });
            await actionSequence([{ type: 'click', element: '@send/review-button' }]);
            const { precomposedTx } = services.store.getState().wallet.send;
            // The fee of a token transfer is in another coin.
            const fee = token ? '0' : precomposedTx!.fee;
            expect(BigInt(precomposedTx!.totalSpent) - BigInt(fee)).toBe(BigInt(amount));
            expect(signTransaction).toHaveBeenCalledWith(
                symbol,
                expect.objectContaining({
                    // Ethereum signs the form, Bitcoin-like coins and Cardano the composed outputs.
                    formState: expect.objectContaining({
                        outputs: [expect.objectContaining({ amount: '0.5' })],
                    }),
                    precomposedTransaction: expect.objectContaining({
                        outputs: [expect.objectContaining({ amount })],
                    }),
                }),
            );

            unmount();
        },
        TEST_TIMEOUT,
    );

    it(
        'keeps Send max of another output when a scan fills in an amount',
        async () => {
            const { callback, unmount } = await scanWithSendMax({
                ...fixtures.scannedAmountOfSecondOutput,
                outputId: 1,
            });
            await waitFor(() =>
                expect(callback.getContextValues?.().getValues('outputs.1.amount')).toBe('0.5'),
            );

            expect(callback.getContextValues?.().getValues('setMaxOutputId')).toBe(0);

            unmount();
        },
        TEST_TIMEOUT,
    );

    it.each(['', 'ethereum:'])(
        'uses the scanned address "%s…" instead of an earlier resolved name',
        async prefix => {
            const { address, store } = fixtures.scannedAfterResolvedName;
            const { callback, unmount } = await scanWithSendMax({ store, uri: prefix + address });

            await waitFor(() =>
                expect(callback.getContextValues?.().composedLevels?.normal).toMatchObject({
                    outputs: [{ address }],
                }),
            );
            expect(callback.getContextValues?.().getValues('outputs.0')).toMatchObject({
                address,
                resolvedAddress: undefined,
            });

            unmount();
        },
        TEST_TIMEOUT,
    );

    it.each(fixtures.missingToken)(
        'keeps the form when the account does not hold the scanned token: $description',
        async ({ address, code, store }) => {
            const { callback, services, unmount } = await scanWithSendMax({ store, uri: code });

            await waitFor(() =>
                expect(services.store.getActions()).toContainEqual(
                    expect.objectContaining({
                        payload: expect.objectContaining({ type: 'qr-incorrect-address' }),
                    }),
                ),
            );
            expect(callback.getContextValues?.().getValues()).toMatchObject({
                outputs: [{ address, token: null }],
                setMaxOutputId: 0,
            });

            unmount();
        },
        TEST_TIMEOUT,
    );
});
