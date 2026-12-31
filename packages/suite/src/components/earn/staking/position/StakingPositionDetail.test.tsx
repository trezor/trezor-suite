import '@suite-common/test-utils/globalOverrides';

import { type Reducer } from '@reduxjs/toolkit';
import { act, screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import { closeModal, modalReducer, openModal } from '@suite/modal';
import {
    type GotoThunkDeps,
    type PathString,
    type RouteParams,
    type RouterPath,
    type SuiteRouterHistory,
    getAppWithParams,
    getRoute,
    routerLocationChange,
    routerReducer,
} from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { stakingActions, stakingReducer } from '@suite-common/earn-staking';
import { mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    stakingAmountSchema,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account, type DiscoveryStatus } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetail } from './StakingPositionDetail';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';
import {
    ADA,
    DEVICE_STATE,
    ETH,
    createEarnStakingTableState,
    ethProduct,
    mockStakedPosition,
    products,
    solProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const CONTENT = '@earn/staking-position/content';
const EMPTY_STAKING_CARD = '@wallet/staking/empty-card';
const BALANCE_CARD = '@earn/staking-position/balance';
const INSTANT_STAKE_BANNER = '@staking/instant-stake-banner';

const ethAccount = mockWalletAccount({
    symbol: ETH,
    descriptor: 'ETH' as Account['descriptor'],
    deviceState: DEVICE_STATE,
    index: 0,
    accountType: 'normal',
});

const ethAccountParams = { symbol: ETH, accountIndex: 0, accountType: 'normal' } as const;

const ethPosition = mockStakedPosition(ethProduct.id, '1000000000000000000');

// Enough balance for the minimum stake of the mocked product, so the page offers to stake.
const adaAccount = mockWalletAccount({
    symbol: ADA,
    descriptor: 'ADA' as Account['descriptor'],
    deviceState: DEVICE_STATE,
    index: 0,
    accountType: 'normal',
    availableBalance: '10000000000000000000',
});

const adaAccountParams = { symbol: ADA, accountIndex: 0, accountType: 'normal' } as const;

// A Cardano stake key delegates to one pool, so its products exclude each other on an account.
const OFFERED_PRODUCT = 'Offered Cardano product';
const RETIRED_PRODUCT = 'Retired Cardano product';

const adaOfferedProduct = mockStakingProductDescriptor({
    name: OFFERED_PRODUCT,
    networkSymbol: ADA,
    type: 'native',
    operations: ['stake', 'unstake', 'claim', 'vote'],
    exclusivity: 'account',
    options: [],
});
const adaRetiredProduct = mockStakingProductDescriptor({
    name: RETIRED_PRODUCT,
    networkSymbol: ADA,
    providerId: stakingProviderIdSchema.parse('fivebinaries'),
    type: 'native',
    operations: ['unstake', 'claim', 'vote'],
    exclusivity: 'account',
    options: [],
    consentKey: null,
});

const adaDescriptors = [
    ...products.filter(({ networkSymbol }) => networkSymbol !== ADA),
    adaOfferedProduct,
    adaRetiredProduct,
];

type RenderDetailOptions = {
    positions?: readonly StakingPosition[];
    modal?: MockSuiteState['modal'];
    discovery?: DiscoveryStatus['status'];
    /** The Ethereum account as discovery left it, as a placeholder of a failed backend. */
    routeEthAccount?: Account;
    isDeviceConnected?: boolean;
    /** The device switcher open over the page, with the page's own location left in the history. */
    foregroundApp?: Pick<RouterPath, 'pathname' | 'hash'>;
};

const renderDetail = (
    params: RouteParams | undefined,
    {
        positions = [ethPosition],
        modal = mockInitialAppState.modal,
        discovery,
        routeEthAccount = ethAccount,
        isDeviceConnected = false,
        foregroundApp,
    }: RenderDetailOptions = {},
) => {
    const tableState = createEarnStakingTableState({
        accounts: [routeEthAccount, adaAccount],
        descriptors: adaDescriptors,
        positions: {
            [ethAccount.key]: positions.filter(({ productId }) => productId === ethProduct.id),
            [adaAccount.key]: positions.filter(({ productId }) => productId !== ethProduct.id),
        },
    });
    const devicePath = tableState.device.selectedDevice?.path;
    const initialState: MockSuiteState = {
        ...tableState,
        device: {
            ...tableState.device,
            selectedDevice:
                tableState.device.selectedDevice === undefined
                    ? undefined
                    : { ...tableState.device.selectedDevice, connected: isDeviceConnected },
        },
        wallet: {
            ...tableState.wallet,
            discovery:
                discovery === undefined || devicePath === undefined
                    ? tableState.wallet.discovery
                    : ({
                          [devicePath]: { status: discovery },
                      } as unknown as MockSuiteState['wallet']['discovery']),
        },
        modal,
        router: {
            ...mockInitialAppState.router,
            ...(foregroundApp === undefined
                ? {
                      pathname: '/earn/staking',
                      app: 'earn-staking',
                      route: getRoute('earn-staking-position'),
                      params,
                  }
                : {
                      pathname: '/switch-device',
                      app: 'switch-device',
                      route: getRoute('suite-switch-device'),
                      params: { cancelable: true },
                  }),
        } as MockSuiteState['router'],
    };
    const reducer: Reducer<MockSuiteState> = (state = initialState, action) => ({
        ...state,
        earn: { ...state.earn, staking: stakingReducer(state.earn.staking, action) },
        modal: modalReducer(state.modal, action),
        router: routerReducer(state.router, action),
    });
    const replace = mock<SuiteRouterHistory['replace']>();
    const navigate = mock<SuiteRouterHistory['navigate']>();
    const { services } = createTestCompositionRoot<GotoThunkDeps, MockSuiteState>({
        preloadedState: initialState,
        reducer,
        services: () => ({
            suiteRouterHistory: {
                ...mockSuiteRouterHistory(),
                ...(foregroundApp && {
                    getLocation: (): RouterPath => ({
                        ...foregroundApp,
                        search: '' as RouterPath['search'],
                    }),
                }),
                replace,
                navigate,
            },
        }),
    });

    renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetail />,
    );

    return { replace, navigate, store: services.store };
};

describe('StakingPositionDetail', () => {
    it('shows the content of the routed account and product, leaving its address alone', () => {
        const { replace, navigate } = renderDetail({
            ...ethAccountParams,
            productId: ethProduct.id,
        });

        expect(screen.getByTestId(CONTENT)).toBeInTheDocument();
        expect(replace).not.toHaveBeenCalled();
        expect(navigate).not.toHaveBeenCalled();
    });

    it('shows the position of an account that stakes in the product', () => {
        renderDetail({ ...ethAccountParams, productId: ethProduct.id });

        expect(screen.getByTestId(BALANCE_CARD)).toBeInTheDocument();
        expect(screen.queryByTestId(EMPTY_STAKING_CARD)).not.toBeInTheDocument();
    });

    it('welcomes an account that has not staked in the product yet instead of an empty position', () => {
        renderDetail({ ...ethAccountParams, productId: ethProduct.id }, { positions: [] });

        expect(screen.getByTestId(CONTENT)).toBeInTheDocument();
        expect(screen.getByTestId(EMPTY_STAKING_CARD)).toBeInTheDocument();
        expect(screen.queryByTestId(BALANCE_CARD)).not.toBeInTheDocument();
    });

    it('keeps the message of an instant payout that ended the whole staking', () => {
        const { store } = renderDetail(
            { ...ethAccountParams, productId: ethProduct.id },
            {
                positions: [
                    {
                        ...ethPosition,
                        pendingTransactions: [{ txid: '0x1', operation: 'unstake' }],
                    },
                ],
            },
        );
        const syncPositions = (positions: readonly StakingPosition[]) =>
            act(() => {
                store.dispatch(
                    stakingActions.positionsSynced({
                        accountKey: ethAccount.key,
                        positions,
                        transactions: {},
                    }),
                );
            });

        syncPositions([
            {
                ...ethPosition,
                details: {
                    kind: 'everstake-pooled',
                    instantFills: [
                        {
                            txid: '0x1',
                            operation: 'unstake',
                            amount: stakingAmountSchema.parse('1000000000000000000'),
                        },
                    ],
                },
            },
        ]);
        syncPositions([]);

        expect(screen.getByTestId(EMPTY_STAKING_CARD)).toBeInTheDocument();
        expect(screen.getByTestId(INSTANT_STAKE_BANNER)).toBeInTheDocument();
    });

    it('keeps its content while a foreground app, as the device switcher, is open over it', () => {
        renderDetail(undefined, {
            foregroundApp: {
                pathname: '/earn/staking' as RouterPath['pathname'],
                hash: `#/eth/0/normal/${ethProduct.id}` as RouterPath['hash'],
            },
        });

        expect(screen.getByTestId(CONTENT)).toBeInTheDocument();
    });

    it('offers to retry an account whose backend failed, rather than show it empty', () => {
        renderDetail(
            { ...ethAccountParams, productId: ethProduct.id },
            {
                routeEthAccount: {
                    ...ethAccount,
                    failed: true,
                    error: 'Backend unreachable',
                    errorCode: undefined,
                },
            },
        );

        expect(screen.getByTestId('@accounts/account-not-loaded')).toBeInTheDocument();
        expect(screen.getByTestId('@accounts/account-not-loaded/retry-button')).toBeInTheDocument();
        expect(screen.queryByTestId(CONTENT)).not.toBeInTheDocument();
    });

    it('tells a discovery that failed before it created the account, rather than a missing one', () => {
        renderDetail(
            { ...ethAccountParams, accountIndex: 9, productId: ethProduct.id },
            { discovery: 'failed', isDeviceConnected: true },
        );

        expect(
            screen.getByText(messages.TR_ACCOUNT_EXCEPTION_DISCOVERY_ERROR.defaultMessage),
        ).toBeInTheDocument();
        expect(
            screen.queryByText(messages.TR_ACCOUNT_EXCEPTION_NOT_EXIST.defaultMessage),
        ).not.toBeInTheDocument();
    });

    it('waits for the discovery of a connected device to create the account', () => {
        renderDetail(
            { ...ethAccountParams, accountIndex: 9, productId: ethProduct.id },
            { discovery: 'progress', isDeviceConnected: true },
        );

        expect(
            screen.queryByText(messages.TR_ACCOUNT_EXCEPTION_NOT_EXIST.defaultMessage),
        ).not.toBeInTheDocument();
        expect(screen.queryByTestId(CONTENT)).not.toBeInTheDocument();
    });

    it('says the account does not exist rather than wait while no device is connected', () => {
        renderDetail(
            { ...ethAccountParams, accountIndex: 9, productId: ethProduct.id },
            { discovery: 'progress', isDeviceConnected: false },
        );

        expect(
            screen.getByText(messages.TR_ACCOUNT_EXCEPTION_NOT_EXIST.defaultMessage),
        ).toBeInTheDocument();
    });

    it.each([
        ['an unknown product', 'eth:eth:unknown:pooled'],
        ['a malformed product id', 'not-a-product'],
        ['a product of another network', solProduct.id],
    ])('says the product does not exist for %s', (_, productId) => {
        renderDetail({ ...ethAccountParams, productId });

        expect(
            screen.getByText(messages.TR_EARN_STAKING_PRODUCT_NOT_EXIST.defaultMessage),
        ).toBeInTheDocument();
        expect(screen.queryByTestId(CONTENT)).not.toBeInTheDocument();
    });

    it('replaces its address with the product it shows, so a back does not return to the stale one', () => {
        const { replace, navigate, store } = renderDetail(
            { ...adaAccountParams, productId: adaOfferedProduct.id },
            { positions: [mockStakedPosition(adaRetiredProduct.id, '100000000')] },
        );

        expect(replace).toHaveBeenCalledTimes(1);
        expect(replace).toHaveBeenCalledWith({
            pathname: '/earn/staking',
            hash: `#/ada/0/normal/${adaRetiredProduct.id}`,
        });
        expect(navigate).not.toHaveBeenCalled();
        expect(store.getState().router.params).toEqual({
            ...adaAccountParams,
            productId: adaRetiredProduct.id,
        });
    });

    it('starts the content afresh for another account, so no state of the last one carries over', () => {
        const { store } = renderDetail({ ...ethAccountParams, productId: ethProduct.id });
        const content = screen.getByTestId(CONTENT);

        act(() => {
            store.dispatch(
                routerLocationChange({
                    ...getAppWithParams({
                        pathname: '/earn/staking' as PathString,
                        hash: `#/ada/0/normal/${adaOfferedProduct.id}` as RouterPath['hash'],
                    }),
                    pathname: '/earn/staking' as PathString,
                    hash: `#/ada/0/normal/${adaOfferedProduct.id}` as RouterPath['hash'],
                }),
            );
        });

        expect(screen.getByTestId(CONTENT)).not.toBe(content);
    });

    it('replaces its address once an open modal stops blocking the navigation', () => {
        const { replace, store } = renderDetail(
            { ...adaAccountParams, productId: adaOfferedProduct.id },
            {
                positions: [mockStakedPosition(adaRetiredProduct.id, '100000000')],
                modal: modalReducer(undefined, openModal({ type: 'claim', account: adaAccount })),
            },
        );

        expect(screen.getByText(RETIRED_PRODUCT)).toBeInTheDocument();
        expect(replace).not.toHaveBeenCalled();

        act(() => {
            store.dispatch(closeModal());
        });

        expect(replace).toHaveBeenCalledWith({
            pathname: '/earn/staking',
            hash: `#/ada/0/normal/${adaRetiredProduct.id}`,
        });
    });
});
