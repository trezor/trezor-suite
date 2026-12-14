import '@suite-common/test-utils/globalOverrides';

import { type Reducer } from '@reduxjs/toolkit';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { initialState as selectedAccountInitialState } from '@suite/account';
import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { openModal } from '@suite/modal';
import { type GotoThunkDeps, routerReducer } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { events as sharedEvents } from '@suite-common/analytics';
import { selectWalletAssetKey } from '@suite-common/assets';
import { mockNetworkIcon, mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { prepareTokenDefinitionsReducer } from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type StaticSessionId } from '@trezor/device-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type GetAssetActivation } from '@trezor/network-module-suite-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { AssetDetailMenu } from './AssetDetailMenu';
import { mockExtraDependenciesForReducers } from '../../../../../mocks/mockExtraDependenciesForReducers';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

global.ResizeObserver = class MockedResizeObserver {
    observe = jest.fn();
    unobserve = jest.fn();
    disconnect = jest.fn();
};

const networkIcon = mockNetworkIcon();

const DEVICE_STATE = '1stTestnetAddress@device_id:0' as StaticSessionId;

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const XRP = asNetworkSymbol('xrp');
const ADA = asNetworkSymbol('ada');

const tokenDefinitionsReducer = prepareTokenDefinitionsReducer(mockExtraDependenciesForReducers);

const USDC_ON_ETH = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as TokenAddress;
const HOSKY_POLICY_ID = 'a0028f350aaabe0545fdcb56b039bfb08e4bb4d8c4d7c3c7d481c235';
const HOSKY_ON_ADA = `${HOSKY_POLICY_ID}484f534b59` as TokenAddress;
const HOSKY_FINGERPRINT = 'asset17q7r59zlc3dgw0venc80pdv566q6yguw03f0d9';

const ethereumAccount = mockWalletAccount({
    symbol: ETH,
    formattedBalance: '2',
    tokens: [
        mockAccountToken({
            name: 'USD Coin',
            symbol: 'USDC',
            contract: USDC_ON_ETH,
            balance: '2400',
        }),
    ],
});

const WETH_ON_ETH = '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2' as TokenAddress;

const wrappedEther = mockAccountToken({
    name: 'Wrapped Ether',
    symbol: 'WETH',
    contract: WETH_ON_ETH,
    balance: '1.5',
});

const wrappedEtherAccount = mockWalletAccount({
    symbol: ETH,
    formattedBalance: '2',
    tokens: [wrappedEther],
});

const otherWrappedEtherAccount = mockWalletAccount({
    symbol: ETH,
    index: 1,
    descriptor: asAccountDescriptor('otherWrappedEtherHolder'),
    formattedBalance: '1',
    tokens: [wrappedEther],
});

const UNWRAP_FIRMWARE = { major_version: 2, minor_version: 12, patch_version: 4 };
const FIRMWARE_BEFORE_UNWRAP = { major_version: 2, minor_version: 12, patch_version: 3 };

const UNKNOWN_TOKEN = '0x1111111111111111111111111111111111111111' as TokenAddress;

const unrecognizedTokenAccount = mockWalletAccount({
    symbol: ETH,
    formattedBalance: '2',
    tokens: [mockAccountToken({ contract: UNKNOWN_TOKEN, balance: '5' })],
});

const bitcoinAccount = mockWalletAccount({ symbol: BTC, formattedBalance: '0.1' });
const rippleAccount = mockWalletAccount({ symbol: XRP, formattedBalance: '50' });
const cardanoAccount = mockWalletAccount({
    symbol: ADA,
    formattedBalance: '100',
    tokens: [
        mockAccountToken({
            name: 'HOSKY Token',
            symbol: 'HOSKY',
            contract: HOSKY_ON_ADA,
            balance: '1000000',
            policyId: HOSKY_POLICY_ID,
            fingerprint: HOSKY_FINGERPRINT,
        }),
    ],
});

type MenuOptions = {
    firmware?: typeof UNWRAP_FIRMWARE;
    isDebugModeActive?: boolean;
};

const getInitialState = (
    accounts: Account[],
    { firmware = UNWRAP_FIRMWARE, isDebugModeActive = false }: MenuOptions = {},
): MockSuiteState => ({
    ...mockInitialAppState,
    debug: { ...mockInitialAppState.debug, showDebugMenu: isDebugModeActive },
    networks: mockNetworksState([BTC, ETH, XRP, ADA]),
    metadata: {
        ...mockInitialAppState.metadata,
        providers: [],
        selectedProvider: { labels: '', passwords: '' },
    },
    device: {
        ...mockInitialAppState.device,
        selectedDevice: mockSuiteDevice({ state: { staticSessionId: DEVICE_STATE } }, firmware),
    },
    tokenDefinitions: {
        [ETH]: {
            coin: {
                data: [USDC_ON_ETH, WETH_ON_ETH],
                error: false,
                isLoading: false,
                hide: [],
                show: [],
            },
        },
        [ADA]: {
            coin: { data: [HOSKY_POLICY_ID], error: false, isLoading: false, hide: [], show: [] },
        },
    },
    wallet: {
        ...mockInitialAppState.wallet,
        selectedAccount: selectedAccountInitialState,
        accounts,
        settings: {
            ...mockInitialAppState.wallet.settings,
            enabledNetworks: [BTC, ETH, XRP, ADA],
        },
    },
});

const mockReport = jest.fn();

const renderMenu = (
    accounts: Account[],
    symbol: NetworkSymbol,
    contractAddress?: TokenAddress,
    options?: MenuOptions,
) => {
    const initialState = getInitialState(accounts, options);
    const reducer: Reducer<MockSuiteState> = (state = initialState, action) => ({
        ...state,
        router: routerReducer(state.router, action),
        tokenDefinitions: tokenDefinitionsReducer(state.tokenDefinitions, action),
    });
    const { services } = createTestCompositionRoot<
        GotoThunkDeps & WithServices<DesktopAnalyticsDep>,
        MockSuiteState
    >({
        preloadedState: initialState,
        reducer,
        services: () => ({
            suiteRouterHistory: mockSuiteRouterHistory(),
            analytics: mockDesktopAnalytics(mockReport),
        }),
    });
    const assetKey = selectWalletAssetKey(services.store.getState(), symbol, contractAddress);

    if (assetKey === undefined) {
        throw new Error('The asset is not in the wallet.');
    }

    const getAssetActivation: GetAssetActivation = () => null;
    renderWithProviders(
        { ...services, networks: { networkIcon }, getAssetActivation },
        <AssetDetailMenu assetKey={assetKey} />,
    );

    return services;
};

const openMenu = async () => {
    await userEvent.click(screen.getByTestId('@asset-detail/menu'));
    await screen.findByTestId('@asset-detail/menu/accounts');
};

describe('AssetDetailMenu', () => {
    beforeEach(() => {
        mockReport.mockClear();
    });

    it('reports opening the menu', async () => {
        renderMenu([ethereumAccount], ETH, USDC_ON_ETH);

        await openMenu();

        expect(mockReport).toHaveBeenCalledTimes(1);
        expect(mockReport).toHaveBeenCalledWith({
            type: events.assetsActionsEvent.name,
            payload: { action: 'more-menu', networkSymbol: ETH, contractAddress: USDC_ON_ETH },
        });
    });

    it('describes a token with its network, accounts and contract, and offers every action', async () => {
        renderMenu([ethereumAccount, bitcoinAccount], ETH, USDC_ON_ETH);

        await openMenu();

        expect(screen.getByTestId('@asset-detail/menu/network')).toHaveTextContent('Ethereum');
        expect(screen.getByTestId('@asset-detail/menu/accounts')).toHaveTextContent('1');
        expect(screen.getByTestId('@asset-detail/menu/contract')).toHaveTextContent(
            '0xa0b86991...3606eb48',
        );
        expect(screen.getByTestId('@asset-detail/menu/sign-verify')).toBeInTheDocument();
        expect(screen.getByTestId('@asset-detail/menu/walletconnect')).toBeInTheDocument();
        expect(screen.getByTestId('@asset-detail/menu/hide-token')).toBeInTheDocument();
        expect(screen.getByTestId('@asset-detail/menu/explorer')).toBeInTheDocument();
    });

    it('copies the whole contract when the shortened one is copied by hand', async () => {
        renderMenu([ethereumAccount], ETH, USDC_ON_ETH);
        const setData = jest.fn();

        await openMenu();
        fireEvent.copy(screen.getByTestId('@asset-detail/menu/contract'), {
            clipboardData: { setData },
        });

        expect(setData).toHaveBeenCalledWith('text/plain', USDC_ON_ETH);
    });

    it('leaves reporting the copy to the confirmation modal, which the user can cancel', async () => {
        const services = renderMenu([ethereumAccount], ETH, USDC_ON_ETH);

        await openMenu();
        mockReport.mockClear();
        await userEvent.click(screen.getByTestId('@asset-detail/menu/contract/copy'));

        expect(services.store.getActions()).toContainEqual(
            openModal({
                type: 'copy-address',
                addressType: 'contract',
                address: USDC_ON_ETH,
                copyAnalyticsFrom: 'asset-detail',
            }),
        );
        expect(mockReport).not.toHaveBeenCalled();
    });

    it('offers a coin neither a contract nor hiding', async () => {
        renderMenu([ethereumAccount, bitcoinAccount], BTC);

        await openMenu();

        expect(screen.getByTestId('@asset-detail/menu/network')).toHaveTextContent('Bitcoin');
        expect(screen.queryByTestId('@asset-detail/menu/contract')).not.toBeInTheDocument();
        expect(screen.queryByTestId('@asset-detail/menu/hide-token')).not.toBeInTheDocument();
        expect(screen.getByTestId('@asset-detail/menu/sign-verify')).toBeInTheDocument();
        expect(screen.getByTestId('@asset-detail/menu/walletconnect')).toBeInTheDocument();
        expect(screen.getByTestId('@asset-detail/menu/explorer')).toBeInTheDocument();
    });

    it('leaves out sign & verify and WalletConnect where the network has neither', async () => {
        renderMenu([rippleAccount], XRP);

        await openMenu();

        expect(screen.queryByTestId('@asset-detail/menu/sign-verify')).not.toBeInTheDocument();
        expect(screen.queryByTestId('@asset-detail/menu/walletconnect')).not.toBeInTheDocument();
        expect(screen.getByTestId('@asset-detail/menu/explorer')).toBeInTheDocument();
    });

    it('describes a Cardano token by its fingerprint and policy ID', async () => {
        renderMenu([cardanoAccount], ADA, HOSKY_ON_ADA);

        await openMenu();

        expect(screen.getByTestId('@asset-detail/menu/network')).toHaveTextContent('Cardano');
        expect(screen.getByTestId('@asset-detail/menu/fingerprint')).toHaveTextContent(
            'asset17q...uw03f0d9',
        );
        expect(screen.getByTestId('@asset-detail/menu/policyId')).toHaveTextContent(
            'a0028f35...d481c235',
        );
        expect(screen.queryByTestId('@asset-detail/menu/contract')).not.toBeInTheDocument();
        expect(screen.getByTestId('@asset-detail/menu/hide-token')).toBeInTheDocument();
        expect(screen.getByTestId('@asset-detail/menu/explorer')).toBeInTheDocument();
    });

    it('hides the token in place, and shows it again', async () => {
        const services = renderMenu([ethereumAccount], ETH, USDC_ON_ETH);
        const routeBefore = services.store.getState().router.route;

        await openMenu();
        await userEvent.click(screen.getByTestId('@asset-detail/menu/hide-token'));

        await waitFor(() => {
            expect(services.store.getState().tokenDefinitions[ETH]?.coin?.hide).toEqual([
                USDC_ON_ETH,
            ]);
        });
        expect(services.store.getState().router.route).toBe(routeBefore);

        await openMenu();
        expect(screen.queryByTestId('@asset-detail/menu/hide-token')).not.toBeInTheDocument();
        await userEvent.click(screen.getByTestId('@asset-detail/menu/show-token'));

        await waitFor(() => {
            expect(services.store.getState().tokenDefinitions[ETH]?.coin?.hide).toEqual([]);
        });
    });

    it('offers no hiding for a token held at zero, which would leave no way to show it again', async () => {
        const emptiedAccount = mockWalletAccount({
            symbol: ETH,
            formattedBalance: '2',
            tokens: [mockAccountToken({ contract: USDC_ON_ETH, balance: '0' })],
        });
        renderMenu([emptiedAccount], ETH, USDC_ON_ETH);

        await openMenu();

        expect(screen.getByTestId('@asset-detail/menu/accounts')).toHaveTextContent('1');
        expect(screen.queryByTestId('@asset-detail/menu/hide-token')).not.toBeInTheDocument();
    });

    it('reports hiding the token', async () => {
        renderMenu([ethereumAccount], ETH, USDC_ON_ETH);

        await openMenu();
        await userEvent.click(screen.getByTestId('@asset-detail/menu/hide-token'));

        expect(mockReport).toHaveBeenLastCalledWith({
            type: events.assetsActionsEvent.name,
            payload: { action: 'hide-token', networkSymbol: ETH, contractAddress: USDC_ON_ETH },
        });
    });

    it('warns before showing a token nothing vouches for', async () => {
        const services = renderMenu([unrecognizedTokenAccount], ETH, UNKNOWN_TOKEN);

        await openMenu();
        await userEvent.click(screen.getByTestId('@asset-detail/menu/show-token'));
        await userEvent.click(await screen.findByTestId('@hidden-tokens/unhide/confirm'));

        await waitFor(() => {
            expect(services.store.getState().tokenDefinitions[ETH]?.coin?.show).toEqual([
                UNKNOWN_TOKEN,
            ]);
        });
    });

    it('offers neither hiding nor showing for a coin', async () => {
        renderMenu([bitcoinAccount], BTC);

        await openMenu();

        expect(screen.queryByTestId('@asset-detail/menu/hide-token')).not.toBeInTheDocument();
        expect(screen.queryByTestId('@asset-detail/menu/show-token')).not.toBeInTheDocument();
    });

    it('opens sign & verify on an account of the network', async () => {
        const services = renderMenu([ethereumAccount], ETH, USDC_ON_ETH);

        await openMenu();
        await userEvent.click(screen.getByTestId('@asset-detail/menu/sign-verify'));

        await waitFor(() => {
            expect(services.store.getState().router.route?.name).toBe('wallet-sign-verify');
        });
        expect(services.store.getState().router.params).toMatchObject({
            symbol: ETH,
            accountIndex: ethereumAccount.index,
            accountType: ethereumAccount.accountType,
        });
    });
    it('asks which account to unwrap from, even when only one holds wrapped ether', async () => {
        const services = renderMenu([wrappedEtherAccount], ETH, WETH_ON_ETH);
        const routeBefore = services.store.getState().router.route;

        await openMenu();
        await userEvent.click(screen.getByTestId('@asset-detail/menu/unwrap'));

        const account = await screen.findByTestId(
            `@asset-detail/unwrap/${wrappedEtherAccount.accountType}/${wrappedEtherAccount.index}`,
        );

        expect(services.store.getState().router.route).toBe(routeBefore);
        await userEvent.click(account);

        await waitFor(() => {
            expect(services.store.getState().router.route?.name).toBe('earn-yield-unwrap');
        });
        expect(services.store.getState().router.params).toMatchObject({
            symbol: ETH,
            accountIndex: wrappedEtherAccount.index,
            accountType: wrappedEtherAccount.accountType,
        });
        expect(mockReport).toHaveBeenLastCalledWith({
            type: sharedEvents.yieldNavigateEvent.name,
            payload: {
                action: 'continue',
                from: 'asset-detail-menu',
                to: 'unwrap-form',
                networkSymbol: ETH,
            },
        });
    });

    it('unwraps from the account chosen among those holding wrapped ether', async () => {
        const services = renderMenu(
            [wrappedEtherAccount, otherWrappedEtherAccount],
            ETH,
            WETH_ON_ETH,
        );

        await openMenu();
        await userEvent.click(screen.getByTestId('@asset-detail/menu/unwrap'));
        await userEvent.click(
            await screen.findByTestId(
                `@asset-detail/unwrap/${otherWrappedEtherAccount.accountType}/${otherWrappedEtherAccount.index}`,
            ),
        );

        await waitFor(() => {
            expect(services.store.getState().router.route?.name).toBe('earn-yield-unwrap');
        });
        expect(services.store.getState().router.params).toMatchObject({
            accountIndex: otherWrappedEtherAccount.index,
        });
    });

    it('does not start unwrapping on firmware too old to sign it', async () => {
        const services = renderMenu([wrappedEtherAccount], ETH, WETH_ON_ETH, {
            firmware: FIRMWARE_BEFORE_UNWRAP,
        });
        const routeBefore = services.store.getState().router.route;

        await openMenu();
        await userEvent.click(screen.getByTestId('@asset-detail/menu/unwrap'));

        expect(services.store.getState().router.route).toBe(routeBefore);
        expect(mockReport).not.toHaveBeenCalledWith(
            expect.objectContaining({ type: sharedEvents.yieldNavigateEvent.name }),
        );
    });

    it('offers no unwrapping for a token that is not the wrapped coin', async () => {
        renderMenu([ethereumAccount], ETH, USDC_ON_ETH);

        await openMenu();

        expect(screen.queryByTestId('@asset-detail/menu/unwrap')).not.toBeInTheDocument();
    });

    it('offers wrapping the coin in debug mode only, and marks it so', async () => {
        renderMenu([ethereumAccount], ETH);

        await openMenu();

        expect(screen.queryByTestId('@asset-detail/menu/wrap')).not.toBeInTheDocument();

        cleanup();
        renderMenu([ethereumAccount], ETH, undefined, { isDebugModeActive: true });

        await openMenu();

        expect(screen.getByTestId('@asset-detail/menu/wrap')).toHaveTextContent('Debug only');
        expect(screen.queryByTestId('@asset-detail/menu/unwrap')).not.toBeInTheDocument();
    });

    it('wraps on the account chosen among those of the coin', async () => {
        const services = renderMenu(
            [wrappedEtherAccount, otherWrappedEtherAccount],
            ETH,
            undefined,
            {
                isDebugModeActive: true,
            },
        );

        await openMenu();
        await userEvent.click(screen.getByTestId('@asset-detail/menu/wrap'));
        await userEvent.click(
            await screen.findByTestId(
                `@asset-detail/wrap/${otherWrappedEtherAccount.accountType}/${otherWrappedEtherAccount.index}`,
            ),
        );

        await waitFor(() => {
            expect(services.store.getState().router.route?.name).toBe('earn-yield-wrap');
        });
        expect(services.store.getState().router.params).toMatchObject({
            symbol: ETH,
            accountIndex: otherWrappedEtherAccount.index,
        });
        expect(mockReport).toHaveBeenLastCalledWith({
            type: sharedEvents.yieldNavigateEvent.name,
            payload: {
                action: 'continue',
                from: 'asset-detail-menu',
                to: 'wrap-form',
                networkSymbol: ETH,
            },
        });
    });

    it('offers no wrapping for the wrapped token itself, nor for a coin that cannot be wrapped', async () => {
        renderMenu([wrappedEtherAccount], ETH, WETH_ON_ETH, { isDebugModeActive: true });

        await openMenu();

        expect(screen.queryByTestId('@asset-detail/menu/wrap')).not.toBeInTheDocument();

        cleanup();
        renderMenu([bitcoinAccount], BTC, undefined, { isDebugModeActive: true });

        await openMenu();

        expect(screen.queryByTestId('@asset-detail/menu/wrap')).not.toBeInTheDocument();
    });
});
