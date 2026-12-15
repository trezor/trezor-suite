import '@suite-common/test-utils/globalOverrides';

import { type Reducer } from '@reduxjs/toolkit';
import { fireEvent, screen, within } from '@testing-library/react';

import { initialState as selectedAccountInitialState } from '@suite/account';
import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { messages } from '@suite/intl';
import { type SuiteRouterHistoryDep, getRoute } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { type StakingDep } from '@suite-common/earn-staking';
import {
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingState,
} from '@suite-common/earn-staking/mocks';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import { mockNetworkIcon, mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { prepareTokenDefinitionsReducer } from '@suite-common/token-definitions';
import { type TokenAddress, toTokenAddress } from '@suite-common/tokens';
import { getWalletAssetKey } from '@suite-common/wallet-core';
import { type Account, type CurrentRate } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { type StaticSessionId } from '@trezor/device-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { AccountAssetOverview } from './AccountAssetOverview';
import { mockExtraDependenciesForReducers } from '../../../../../mocks/mockExtraDependenciesForReducers';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

global.ResizeObserver = class MockedResizeObserver {
    observe = jest.fn();
    unobserve = jest.fn();
    disconnect = jest.fn();
};

const DEVICE_STATE = '1stTestnetAddress@device_id:0' as StaticSessionId;

const SELECTED_DEVICE = mockSuiteDevice({ state: { staticSessionId: DEVICE_STATE } });

const ETH = asNetworkSymbol('eth');
const BTC = asNetworkSymbol('btc');
const ADA = asNetworkSymbol('ada');

const USDC = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
const ONE_INCH = toTokenAddress('0x111111111117dc0aa78b770fa6a738034120c302');
const UNRECOGNIZED = toTokenAddress('0x00000000000000000000000000000000000000ff');

const tokenDefinitionsReducer = prepareTokenDefinitionsReducer(mockExtraDependenciesForReducers);

const withTokenDefinitions: Reducer<MockSuiteState> = (state = mockInitialAppState, action) => ({
    ...state,
    tokenDefinitions: tokenDefinitionsReducer(state.tokenDefinitions, action),
});

const mockRate = (rate: number) => ({ rate, usdRate: rate }) as CurrentRate;

const amount = (value: string) => stakingAmountSchema.parse(value);

const usdcHeld = mockAccountToken({
    name: 'USD Coin',
    symbol: 'USDC',
    contract: USDC,
    balance: '1000',
    decimals: 6,
});

const ethAccount = mockWalletAccount({
    symbol: ETH,
    deviceState: DEVICE_STATE,
    formattedBalance: '1.2',
    tokens: [
        usdcHeld,
        mockAccountToken({ symbol: '1INCH', contract: ONE_INCH, balance: '2.1', decimals: 18 }),
    ],
});

/** Half an ether staked with Everstake, on top of the account's balance. */
const HALF_ETH_STAKED = mockStakingPosition({
    balances: {
        staked: amount('500000000000000000'),
        pending: amount('0'),
        unstaking: amount('0'),
        withdrawable: amount('0'),
        rewards: amount('0'),
    },
    unlocks: [],
});

const adaAccount = mockWalletAccount({
    symbol: ADA,
    deviceState: DEVICE_STATE,
    descriptor: asAccountDescriptor('adaDescriptor'),
    formattedBalance: '100',
    balance: '100000000',
});

/** A Cardano delegation: the whole balance is staked and stays in it. */
const ADA_DELEGATED = mockStakingPosition({
    lockup: 'liquid',
    balances: {
        staked: amount('100000000'),
        pending: amount('0'),
        unstaking: amount('0'),
        withdrawable: amount('0'),
        rewards: amount('0'),
    },
    unlocks: [],
});

const otherEthAccount = mockWalletAccount({
    symbol: ETH,
    deviceState: DEVICE_STATE,
    index: 1,
    descriptor: asAccountDescriptor('otherDescriptor'),
    formattedBalance: '10',
});

const btcAccount = mockWalletAccount({
    symbol: BTC,
    deviceState: DEVICE_STATE,
    formattedBalance: '0.5',
});

const PRICED_RATES = {
    [getFiatRateKey(ETH, 'usd')]: mockRate(3000),
    [getFiatRateKey(ETH, 'usd', USDC)]: mockRate(1),
    [getFiatRateKey(ETH, 'usd', ONE_INCH)]: mockRate(0.29),
    [getFiatRateKey(BTC, 'usd')]: mockRate(60000),
    [getFiatRateKey(ADA, 'usd')]: mockRate(0.5),
};

type GetStateOptions = {
    rates: Record<string, CurrentRate>;
    areSmallBalancesShown?: boolean;
    knownTokens?: TokenAddress[];
    isNftSectionEnabled?: boolean;
    localCurrency?: MockSuiteState['wallet']['settings']['localCurrency'];
};

const networksOf = (accounts: Account[]) => [...new Set(accounts.map(({ symbol }) => symbol))];

const getState = (
    accounts: Account[],
    {
        rates,
        areSmallBalancesShown = true,
        knownTokens = [],
        isNftSectionEnabled = false,
        localCurrency = 'usd',
    }: GetStateOptions,
): MockSuiteState => ({
    ...mockInitialAppState,
    suiteSettings: { ...mockInitialAppState.suiteSettings, isNftSectionEnabled },
    earn: {
        staking: mockStakingState({
            positions: {
                [ethAccount.key]: [HALF_ETH_STAKED],
                [adaAccount.key]: [ADA_DELEGATED],
            },
        }),
    },
    networks: mockNetworksState(networksOf(accounts)),
    device: {
        ...mockInitialAppState.device,
        selectedDevice: SELECTED_DEVICE,
    },
    tokenDefinitions: {
        [ETH]: {
            coin: {
                data: [USDC, ONE_INCH, ...knownTokens],
                error: false,
                isLoading: false,
                hide: [],
                show: [],
            },
        },
    },
    wallet: {
        ...mockInitialAppState.wallet,
        selectedAccount: selectedAccountInitialState,
        accounts,
        settings: {
            ...mockInitialAppState.wallet.settings,
            enabledNetworks: networksOf(accounts),
            localCurrency,
            areHomeAssetSmallBalancesShown: areSmallBalancesShown,
        },
        fiat: {
            ...mockInitialAppState.wallet.fiat,
            current: rates,
        },
    },
});

type RenderOverviewOptions = Partial<GetStateOptions> & {
    /** What the staking API says Ethereum staking pays, as a percentage; nothing by default. */
    ethStakingApy?: number;
};

const ETH_PRODUCT = mockStakingProductDescriptor();

const renderOverview = (
    accounts: [Account, ...Account[]],
    { rates = PRICED_RATES, ethStakingApy, ...options }: RenderOverviewOptions = {},
) => {
    const analytics = mockDesktopAnalytics();
    const suiteRouterHistory = { ...mockSuiteRouterHistory(), navigate: jest.fn() };
    const { services } = createTestCompositionRoot<
        { services: DesktopAnalyticsDep & SuiteRouterHistoryDep & StakingDep },
        MockSuiteState
    >({
        preloadedState: getState(accounts, { rates, ...options }),
        reducer: withTokenDefinitions,
        services: () => ({ analytics, suiteRouterHistory, staking: mockStakingServices() }),
    });
    const queryClient = mockStakingQueryClient({
        productInfo:
            ethStakingApy === undefined
                ? {}
                : { [ETH_PRODUCT.id]: mockStakingProductInfo({ rate: ethStakingApy }) },
    });

    renderWithProviders(
        { ...services, networks: { networkIcon: mockNetworkIcon() } },
        <AccountAssetOverview accountKey={accounts[0].key} deviceKey={SELECTED_DEVICE.key} />,
        { queryClient },
    );

    return { analytics, suiteRouterHistory };
};

const rowTestIds = () =>
    screen.getAllByTestId(/^@wallet\/account-asset\//).map(row => row.getAttribute('data-testid'));

describe('the account overview with the asset-first Home', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('lists the coin, its stake on a row of its own, and its tokens, the most valuable first', () => {
        renderOverview([ethAccount, otherEthAccount]);

        expect(rowTestIds()).toEqual([
            '@wallet/account-asset/eth/coin',
            '@wallet/account-asset/eth/staking',
            `@wallet/account-asset/eth/${USDC}`,
            `@wallet/account-asset/eth/${ONE_INCH}`,
        ]);
        const tokenRow = within(screen.getByTestId(`@wallet/account-asset/eth/${USDC}`));
        expect(tokenRow.getByTestId('@dashboard/home-asset/name')).toHaveTextContent('USD Coin');
        expect(tokenRow.getAllByRole('cell').at(-1)).toHaveTextContent(/\$1,000.*1,000.* USDC/);

        // 1.2 ETH held and 0.5 ETH staked, at $3,000.
        expect(screen.getByTestId('@wallet/account-asset/eth/coin')).toHaveTextContent(
            /\$3,600.*1\.2\d* ETH/,
        );
        expect(screen.getByTestId('@wallet/account-asset/eth/staking')).toHaveTextContent(
            new RegExp(`${messages.TR_EARN_STAKING.defaultMessage}.*\\$1,500.*0\\.5\\d* ETH`),
        );
    });

    it('shows the price on the coin row only, not again on its stake', () => {
        renderOverview([ethAccount]);

        const getPriceText = (testId: string) =>
            screen.getByTestId(testId).querySelectorAll('td')[1]?.textContent;

        expect(getPriceText('@wallet/account-asset/eth/staking')).toBe('');
        expect(getPriceText('@wallet/account-asset/eth/coin')).not.toBe('');
    });

    it('totals this account alone, its stake included, and counts its assets', () => {
        renderOverview([ethAccount, otherEthAccount]);

        // 1.2 ETH + 0.5 ETH staked at $3,000, 1,000 USDC at $1 and 2.1 1INCH at $0.29.
        expect(screen.getByTestId('@wallet/account-assets/fiat-amount')).toHaveTextContent(
            '$6,100.61',
        );
        expect(screen.getByTestId('@wallet/account-assets/balance')).toHaveTextContent(
            messages.TR_ACCOUNT_ASSETS_BALANCE.defaultMessage,
        );
        expect(screen.getByTestId('@wallet/account-assets/count')).toHaveTextContent('3 assets');
    });

    it('shows the rate the stake earns on the staking row, as the mobile row does', () => {
        renderOverview([ethAccount], { ethStakingApy: 3.2 });

        const stakingRow = screen.getByTestId('@wallet/account-asset/eth/staking');
        expect(within(stakingRow).getByTestId('@dashboard/home-asset/name')).toHaveTextContent(
            messages.TR_EARN_STAKING.defaultMessage,
        );
        expect(stakingRow).toHaveTextContent('3.2% APY');
    });

    it('shows no amount on the row of a stake inside the balance, which the coin row already holds', () => {
        renderOverview([adaAccount]);

        const stakingRow = screen.getByTestId('@wallet/account-asset/ada/staking');
        const balanceCell = (row: HTMLElement) => [...row.querySelectorAll('td')].at(-1);

        expect(stakingRow).toHaveTextContent(messages.TR_EARN_STAKING.defaultMessage);
        expect(balanceCell(stakingRow)?.textContent).toBe('');
        // 100 ADA at 50c, counted once.
        expect(balanceCell(screen.getByTestId('@wallet/account-asset/ada/coin'))).toHaveTextContent(
            /\$50\.00.*100(\.0+)? ADA/,
        );
        expect(screen.getByTestId('@wallet/account-assets/fiat-amount')).toHaveTextContent(
            '$50.00',
        );
    });

    it('keeps the tokens it holds none of in a group behind Show more, out of the rows and the count', () => {
        const withEmptyToken = {
            ...ethAccount,
            tokens: [
                mockAccountToken({ symbol: 'USDC', contract: USDC, balance: '1000', decimals: 6 }),
                mockAccountToken({
                    symbol: '1INCH',
                    contract: ONE_INCH,
                    balance: '0',
                    decimals: 18,
                }),
            ],
        };

        renderOverview([withEmptyToken]);

        expect(rowTestIds()).not.toContain(`@wallet/account-asset/eth/${ONE_INCH}`);
        expect(screen.getByTestId('@wallet/account-assets/count')).toHaveTextContent('2 assets');
        expect(screen.queryByTestId('@wallet/account-assets/zero-balance')).not.toBeInTheDocument();

        fireEvent.click(screen.getByTestId('@dashboard/home-asset/expand'));
        fireEvent.click(screen.getByTestId('@wallet/account-assets/zero-balance'));

        expect(rowTestIds()).toContain(`@wallet/account-asset/eth/${ONE_INCH}`);
    });

    it('offers the Home menu without grouping and, while small balances are off, leaves the dust out of the rows but in the total', () => {
        renderOverview([ethAccount], { areSmallBalancesShown: false });

        fireEvent.click(screen.getByTestId('@dashboard/home-asset/grouping'));

        expect(
            screen.queryByTestId('@dashboard/home-asset/grouping/networks'),
        ).not.toBeInTheDocument();
        expect(
            screen.getByTestId('@dashboard/home-asset/small-balances-toggle'),
        ).toBeInTheDocument();
        // 2.1 1INCH is worth 61c.
        expect(rowTestIds()).toEqual([
            '@wallet/account-asset/eth/coin',
            '@wallet/account-asset/eth/staking',
            `@wallet/account-asset/eth/${USDC}`,
        ]);
        expect(screen.getByTestId('@wallet/account-assets/fiat-amount')).toHaveTextContent(
            '$6,100.61',
        );
        expect(screen.getByTestId('@wallet/account-assets/count')).toHaveTextContent('3 assets');
    });

    it('counts an asset without a rate as nothing, as the mobile account total does', () => {
        renderOverview([ethAccount], {
            rates: {
                [getFiatRateKey(ETH, 'usd')]: mockRate(3000),
                [getFiatRateKey(ETH, 'usd', USDC)]: mockRate(1),
            },
        });

        const unpricedRow = within(screen.getByTestId(`@wallet/account-asset/eth/${ONE_INCH}`));
        expect(unpricedRow.getAllByRole('cell')[1]).toHaveTextContent('$-');
        expect(unpricedRow.getByTestId('@asset-table/fiat-balance')).toHaveTextContent('$-');
        expect(unpricedRow.getByTestId('@asset-table/crypto-balance')).toHaveTextContent(
            /^2\.10* 1INCH$/,
        );

        // 1.2 ETH + 0.5 ETH staked at $3,000 and 1,000 USDC at $1; the 1INCH has no rate.
        expect(screen.getByTestId('@wallet/account-assets/fiat-amount')).toHaveTextContent(
            '$6,100.00',
        );
    });

    it('offers no menu on a Bitcoin account worth cents, which has nothing to hide', () => {
        renderOverview([{ ...btcAccount, formattedBalance: '0.00001', balance: '1000' }], {
            areSmallBalancesShown: false,
        });

        expect(rowTestIds()).toEqual(['@wallet/account-asset/btc/coin']);
        expect(screen.queryByTestId('@dashboard/home-asset/grouping')).not.toBeInTheDocument();
    });

    it('keeps the coin listed while Home hides small balances, which hide only tokens', () => {
        renderOverview([{ ...ethAccount, formattedBalance: '0.0002' }], {
            areSmallBalancesShown: false,
        });

        expect(rowTestIds()).toEqual([
            '@wallet/account-asset/eth/coin',
            '@wallet/account-asset/eth/staking',
            `@wallet/account-asset/eth/${USDC}`,
        ]);
    });

    it('shows the crypto balance under the fiat total of an account holding only its coin', () => {
        renderOverview([btcAccount]);

        expect(screen.getByTestId('@wallet/account-assets/fiat-amount')).toHaveTextContent(
            '$30,000.00',
        );
        expect(
            screen.getByTestId('@wallet/account-assets/crypto-amount-with-symbol'),
        ).toHaveTextContent('0.5 BTC');
    });

    it('shows the crypto balance of an Ethereum account holding only ether', () => {
        renderOverview([otherEthAccount]);

        expect(
            screen.getByTestId('@wallet/account-assets/crypto-amount-with-symbol'),
        ).toHaveTextContent('10 ETH');
    });

    it('shows only the fiat total of an account holding a token, which the total includes', () => {
        renderOverview([{ ...otherEthAccount, tokens: [usdcHeld] }]);

        expect(
            screen.queryByTestId('@wallet/account-assets/crypto-amount'),
        ).not.toBeInTheDocument();
    });

    it('shows only the fiat total of an account with a stake, which the total includes', () => {
        renderOverview([adaAccount]);

        expect(
            screen.queryByTestId('@wallet/account-assets/crypto-amount'),
        ).not.toBeInTheDocument();
    });

    it('does not repeat the balance when the totals are shown in the coin itself', () => {
        renderOverview([btcAccount], { localCurrency: 'btc' });

        expect(
            screen.queryByTestId('@wallet/account-assets/crypto-amount'),
        ).not.toBeInTheDocument();
    });

    it('keeps listing the coin, at zero, once everything the account held is spent', () => {
        renderOverview([{ ...btcAccount, formattedBalance: '0', balance: '0' }]);

        expect(rowTestIds()).toEqual(['@wallet/account-asset/btc/coin']);
        expect(screen.getByTestId('@wallet/account-assets/count')).toHaveTextContent('0 assets');
    });

    it('keeps the hidden tokens reachable when they are all the account holds', () => {
        const unrecognizedOnly = mockWalletAccount({
            symbol: ETH,
            deviceState: DEVICE_STATE,
            index: 2,
            descriptor: asAccountDescriptor('unrecognizedHolder'),
            formattedBalance: '0',
            tokens: [mockAccountToken({ symbol: 'SCAM', contract: UNRECOGNIZED, balance: '5' })],
        });

        renderOverview([unrecognizedOnly]);
        fireEvent.click(screen.getByTestId('@dashboard/home-asset/grouping'));

        expect(rowTestIds()).toEqual(['@wallet/account-asset/eth/coin']);
        expect(screen.getByTestId('@dashboard/home-asset/hidden-tokens')).toHaveTextContent(
            messages.TR_HIDDEN_TOKENS.defaultMessage,
        );
    });

    it('brings a hidden NFT collection back to the shown ones, and hides it again', () => {
        const withNft = {
            ...ethAccount,
            tokens: [
                mockAccountToken({
                    standard: 'ERC721',
                    contract: UNRECOGNIZED,
                    balance: '1',
                    ids: ['1'],
                }),
            ],
        };
        const collection = `@dashboard/home-asset-nft/${getWalletAssetKey({
            deviceState: DEVICE_STATE,
            networkSymbol: ETH,
            contractAddress: UNRECOGNIZED,
        })}`;

        // jsdom performs no layout, and the list renders only the rows it has room for.
        jest.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(400);
        jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400);

        const { analytics } = renderOverview([withNft], { isNftSectionEnabled: true });
        fireEvent.click(screen.getByTestId('@dashboard/home-asset-nfts/toggle'));

        expect(screen.getByTestId('@dashboard/home-asset-nfts/hidden')).toHaveTextContent('1');
        expect(screen.getByTestId('@dashboard/home-asset-nfts')).toHaveTextContent(
            'Not included in total',
        );

        fireEvent.click(screen.getByTestId(`${collection}/show`));

        expect(screen.getByTestId(collection)).toBeInTheDocument();
        expect(screen.queryByTestId(`${collection}/show`)).not.toBeInTheDocument();
        expect(screen.getByTestId('@dashboard/home-asset-nfts/shown')).toHaveTextContent('1');
        expect(screen.getByTestId('@dashboard/home-asset-nfts/hidden')).not.toHaveTextContent('1');

        fireEvent.click(screen.getByTestId(`${collection}/hide`));

        expect(screen.getByTestId('@dashboard/home-asset-nfts/hidden')).toHaveTextContent('1');
        expect(screen.getByTestId('@dashboard/home-asset-nfts/shown')).not.toHaveTextContent('1');

        const visibilityEvent = (action: 'show-collection' | 'hide-collection') => ({
            type: events.dashboardNftsEvent.name,
            payload: { action, from: 'account-overview', networkSymbol: 'eth' },
        });

        expect(analytics.report).toHaveBeenNthCalledWith(2, visibilityEvent('show-collection'));
        expect(analytics.report).toHaveBeenNthCalledWith(3, visibilityEvent('hide-collection'));
        expect(analytics.report).toHaveBeenCalledTimes(3);
    });

    it('leaves an unused account to the page, which offers the ways to fund it', () => {
        renderOverview([{ ...btcAccount, formattedBalance: '0', balance: '0', empty: true }]);

        expect(screen.queryByTestId('@wallet/account-assets/table')).not.toBeInTheDocument();
    });

    describe('what navigating away from it reports', () => {
        const navigateEvent = (payload: { type: string; networkSymbol?: string }) => ({
            type: events.navigateFlowEvent.name,
            payload: { action: 'navigate', from: 'account-overview', ...payload },
        });

        it('reports opening an asset', () => {
            const { analytics } = renderOverview([ethAccount]);

            fireEvent.click(screen.getByTestId('@wallet/account-asset/eth/coin'));

            expect(analytics.report).toHaveBeenCalledTimes(1);
            expect(analytics.report).toHaveBeenCalledWith(
                navigateEvent({ type: 'asset', networkSymbol: 'eth' }),
            );
        });

        it('reports opening the hidden tokens', () => {
            const { analytics } = renderOverview([ethAccount]);

            fireEvent.click(screen.getByTestId('@dashboard/home-asset/grouping'));
            fireEvent.click(screen.getByTestId('@dashboard/home-asset/hidden-tokens'));

            expect(analytics.report).toHaveBeenCalledTimes(1);
            expect(analytics.report).toHaveBeenCalledWith(navigateEvent({ type: 'hidden-tokens' }));
        });

        it("opens the account's own hidden tokens, not the whole wallet's", () => {
            const { suiteRouterHistory } = renderOverview([ethAccount]);

            fireEvent.click(screen.getByTestId('@dashboard/home-asset/grouping'));
            fireEvent.click(screen.getByTestId('@dashboard/home-asset/hidden-tokens'));

            expect(suiteRouterHistory.navigate).toHaveBeenCalledWith(
                expect.objectContaining({ pathname: getRoute('wallet-tokens-hidden')?.pattern }),
            );
        });

        it('reports opening the stake as going to Earn', () => {
            const { analytics } = renderOverview([ethAccount]);

            fireEvent.click(screen.getByTestId('@wallet/account-asset/eth/staking'));

            expect(analytics.report).toHaveBeenCalledTimes(1);
            expect(analytics.report).toHaveBeenCalledWith(
                navigateEvent({ type: 'earn', networkSymbol: 'eth' }),
            );
        });
    });

    describe("what using the table reports, in Home's events", () => {
        const tableEvent = (action: string) => ({
            type: events.dashboardAssetTableEvent.name,
            payload: { action, from: 'account-overview', networkSymbol: 'eth' },
        });

        it('reports the small-balance switch in the menu', () => {
            const { analytics } = renderOverview([ethAccount]);

            fireEvent.click(screen.getByTestId('@dashboard/home-asset/grouping'));
            fireEvent.click(screen.getByTestId('@dashboard/home-asset/small-balances-toggle'));

            expect(analytics.report).toHaveBeenCalledTimes(1);
            expect(analytics.report).toHaveBeenCalledWith({
                type: events.dashboardAssetListMenuEvent.name,
                payload: {
                    type: 'show-small-balances',
                    value: false,
                    from: 'account-overview',
                    networkSymbol: 'eth',
                },
            });
        });

        it('reports unfolding the table and folding it back', () => {
            const heldContracts = Array.from({ length: 8 }, (_, index) =>
                toTokenAddress(`0x${String(index + 1).padStart(40, '0')}`),
            );
            const withManyTokens = {
                ...ethAccount,
                tokens: heldContracts.map((contract, index) =>
                    mockAccountToken({
                        symbol: `TKN${index}`,
                        contract,
                        balance: '1',
                        decimals: 18,
                    }),
                ),
            };
            const { analytics } = renderOverview([withManyTokens], { knownTokens: heldContracts });

            fireEvent.click(screen.getByTestId('@dashboard/home-asset/expand'));
            fireEvent.click(screen.getByTestId('@dashboard/home-asset/expand'));

            expect(analytics.report).toHaveBeenCalledTimes(2);
            expect(analytics.report).toHaveBeenNthCalledWith(1, tableEvent('show-more'));
            expect(analytics.report).toHaveBeenNthCalledWith(2, tableEvent('show-less'));
        });

        it('reports opening and closing the NFT section with account context', () => {
            const withNft = {
                ...ethAccount,
                tokens: [
                    mockAccountToken({
                        standard: 'ERC721',
                        contract: UNRECOGNIZED,
                        balance: '1',
                        ids: ['1'],
                    }),
                ],
            };
            const { analytics } = renderOverview([withNft], { isNftSectionEnabled: true });

            const toggle = screen.getByTestId('@dashboard/home-asset-nfts/toggle');
            fireEvent.click(toggle);
            fireEvent.click(toggle);

            expect(analytics.report).toHaveBeenCalledTimes(2);
            expect(analytics.report).toHaveBeenNthCalledWith(1, {
                type: events.dashboardNftsEvent.name,
                payload: {
                    action: 'expand',
                    collectionCount: 0,
                    hiddenCount: 1,
                    from: 'account-overview',
                    networkSymbol: 'eth',
                },
            });
            expect(analytics.report).toHaveBeenNthCalledWith(2, {
                type: events.dashboardNftsEvent.name,
                payload: { action: 'collapse', from: 'account-overview', networkSymbol: 'eth' },
            });
        });

        it('reports opening and closing the tokens it holds none of', () => {
            const withEmptyToken = {
                ...ethAccount,
                tokens: [
                    usdcHeld,
                    mockAccountToken({
                        symbol: '1INCH',
                        contract: ONE_INCH,
                        balance: '0',
                        decimals: 18,
                    }),
                ],
            };
            const { analytics } = renderOverview([withEmptyToken]);

            fireEvent.click(screen.getByTestId('@dashboard/home-asset/expand'));
            fireEvent.click(screen.getByTestId('@wallet/account-assets/zero-balance'));
            fireEvent.click(screen.getByTestId('@wallet/account-assets/zero-balance'));

            expect(analytics.report).toHaveBeenCalledTimes(3);
            expect(analytics.report).toHaveBeenNthCalledWith(1, tableEvent('show-more'));
            expect(analytics.report).toHaveBeenNthCalledWith(2, tableEvent('expand-zero-balance'));
            expect(analytics.report).toHaveBeenNthCalledWith(
                3,
                tableEvent('collapse-zero-balance'),
            );
        });
    });
});
