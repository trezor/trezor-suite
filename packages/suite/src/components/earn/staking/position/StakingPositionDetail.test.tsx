import '@suite-common/test-utils/globalOverrides';

import { type Reducer } from '@reduxjs/toolkit';
import { act, screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import { closeModal, modalReducer, openModal } from '@suite/modal';
import {
    type GotoThunkDeps,
    type RouteParams,
    type SuiteRouterHistory,
    getRoute,
    routerReducer,
} from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { type StakingPosition, stakingProviderIdSchema } from '@suite-common/earn-staking-common';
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
};

const renderDetail = (
    params: RouteParams | undefined,
    {
        positions = [ethPosition],
        modal = mockInitialAppState.modal,
        discovery,
    }: RenderDetailOptions = {},
) => {
    const tableState = createEarnStakingTableState({
        accounts: [ethAccount, adaAccount],
        descriptors: adaDescriptors,
        positions: {
            [ethAccount.key]: positions.filter(({ productId }) => productId === ethProduct.id),
            [adaAccount.key]: positions.filter(({ productId }) => productId !== ethProduct.id),
        },
    });
    const devicePath = tableState.device.selectedDevice?.path;
    const initialState: MockSuiteState = {
        ...tableState,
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
            pathname: '/earn/staking',
            app: 'earn-staking',
            route: getRoute('earn-staking-position'),
            params,
        } as MockSuiteState['router'],
    };
    const reducer: Reducer<MockSuiteState> = (state = initialState, action) => ({
        ...state,
        modal: modalReducer(state.modal, action),
        router: routerReducer(state.router, action),
    });
    const replace = mock<SuiteRouterHistory['replace']>();
    const navigate = mock<SuiteRouterHistory['navigate']>();
    const { services } = createTestCompositionRoot<GotoThunkDeps, MockSuiteState>({
        preloadedState: initialState,
        reducer,
        services: () => ({
            suiteRouterHistory: { ...mockSuiteRouterHistory(), replace, navigate },
        }),
    });

    renderWithProviders(
        { ...services, networks: mockNetworksServices() },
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

    it('renders nothing without route params', () => {
        renderDetail(undefined);

        expect(screen.queryByTestId(CONTENT)).not.toBeInTheDocument();
        expect(
            screen.queryByText(messages.TR_ACCOUNT_EXCEPTION_NOT_EXIST.defaultMessage),
        ).not.toBeInTheDocument();
    });

    it('says the account does not exist when the route names no account of the device', () => {
        renderDetail({ ...ethAccountParams, accountIndex: 1, productId: ethProduct.id });

        expect(
            screen.getByText(messages.TR_ACCOUNT_EXCEPTION_NOT_EXIST.defaultMessage),
        ).toBeInTheDocument();
    });

    it('waits for a running discovery that may still create the routed account', () => {
        renderDetail(
            { ...ethAccountParams, accountIndex: 1, productId: ethProduct.id },
            { discovery: 'progress' },
        );

        expect(
            screen.queryByText(messages.TR_ACCOUNT_EXCEPTION_NOT_EXIST.defaultMessage),
        ).not.toBeInTheDocument();
        expect(screen.queryByTestId(CONTENT)).not.toBeInTheDocument();
    });

    it('says the account does not exist once the discovery completed without it', () => {
        renderDetail(
            { ...ethAccountParams, accountIndex: 1, productId: ethProduct.id },
            { discovery: 'complete' },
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

    it('shows the product the account holds when the route names one that excludes it', () => {
        renderDetail(
            { ...adaAccountParams, productId: adaOfferedProduct.id },
            { positions: [mockStakedPosition(adaRetiredProduct.id, '100000000')] },
        );

        expect(screen.getByText(RETIRED_PRODUCT)).toBeInTheDocument();
        expect(screen.queryByText(OFFERED_PRODUCT)).not.toBeInTheDocument();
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

    it('leaves the address of a product of another network alone', () => {
        const { replace } = renderDetail({ ...ethAccountParams, productId: adaRetiredProduct.id });

        expect(replace).not.toHaveBeenCalled();
    });

    it('follows the position to the product it moved to, as after an update of the provider', () => {
        renderDetail(
            { ...adaAccountParams, productId: adaRetiredProduct.id },
            { positions: [mockStakedPosition(adaOfferedProduct.id, '100000000')] },
        );

        expect(screen.getByText(OFFERED_PRODUCT)).toBeInTheDocument();
    });

    it('offers the product the network stakes on once the routed one holds nothing and takes no stake', () => {
        renderDetail({ ...adaAccountParams, productId: adaRetiredProduct.id }, { positions: [] });

        expect(screen.getByText(OFFERED_PRODUCT)).toBeInTheDocument();
        expect(screen.getByTestId('@earn/staking-position/stake-button')).toBeEnabled();
    });
});
