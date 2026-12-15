import { PORTFOLIO_TRACKER_DEVICE_ID } from '@suite-common/device';
import { mockStakingState } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingPositionBalances,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { asDeviceKey } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import { getWalletAssetKey } from '@suite-common/wallet-core';
import {
    type Account,
    type AccountKey,
    type HomeAssetsTableGrouping,
} from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { FirmwareType, type StaticSessionId } from '@trezor/device-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type AssetTableState,
    selectAreAssetTableSmallBalancesDisplayed,
    selectDisplayedNetworkSymbols,
    selectDisplayedWalletAssetKeys,
    selectDisplayedWalletAssetKeysOfNetwork,
    selectHiddenAssetAmount,
    selectHiddenAssetKeys,
    selectHiddenWalletAssetCount,
    selectHomeAssetGrouping,
    selectHomeAssetTotals,
    selectIsHomeAssetTableFoldable,
    selectIsHomeAssetTableMenuAvailable,
    selectListedWalletAssetAmount,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectNetworkFiatValue,
    selectShownWalletAssetKeys,
    selectSmallBalanceSummary,
    selectWalletAssetAmount,
    selectWalletAssetAvailableAmount,
    selectWalletAssetContractAddress,
    selectWalletAssetFiatValue,
    selectWalletAssetHiddenReason,
    selectWalletAssetNetworkSymbol,
    selectWalletAssetSignVerifyAccounts,
    selectWalletAssetStakingAmount,
    selectWalletAssetStakingRatio,
    selectWalletAssetTokenSymbol,
    selectWalletAssetUnstakingAmount,
    selectWalletAssetUnstakingRatio,
} from './homeAssetTableSelectors';

const DEVICE_KEY = asDeviceKey('device-key');

const ALICE = 'aliceWallet@device:0' as StaticSessionId;
const BOB = 'bobWallet@device:1' as StaticSessionId;

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const POL = asNetworkSymbol('pol');
const DSOL = asNetworkSymbol('dsol');
const ADA = asNetworkSymbol('ada');
const TRX = asNetworkSymbol('trx');

/** What the desktop table folds at; the selectors take whatever a platform passes. */
const ROW_LIMIT = 8;

const USDC_ON_ETH = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as TokenAddress;
const USDC_ON_POL = '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359' as TokenAddress;
const UNKNOWN_TOKEN = '0x0000000000000000000000000000000000000bad' as TokenAddress;

const ETH_STAKING_PRODUCT = mockStakingProductDescriptor();
const ADA_STAKING_PRODUCT = mockStakingProductDescriptor({
    networkSymbol: ADA,
    type: 'native',
    operations: ['stake', 'unstake', 'claim', 'vote'],
    rewardsKind: 'claimable',
});
const TRX_STAKING_PRODUCT = mockStakingProductDescriptor({
    networkSymbol: TRX,
    type: 'native',
    rewardsKind: 'claimable',
});

const amount = (value: string) => stakingAmountSchema.parse(value);

const balances = (overrides: Partial<StakingPositionBalances>): StakingPositionBalances => ({
    staked: amount('0'),
    pending: amount('0'),
    unstaking: amount('0'),
    withdrawable: amount('0'),
    rewards: amount('0'),
    ...overrides,
});

type MockAccountParams = {
    deviceState?: StaticSessionId;
    symbol?: Account['symbol'];
    index?: number;
    balance?: string;
    isVisible?: boolean;
    tokens?: { contract: TokenAddress; balance: string; symbol?: string }[];
};

const mockAccount = ({
    deviceState = ALICE,
    symbol = ETH,
    index = 0,
    balance = '1',
    isVisible = true,
    tokens = [],
}: MockAccountParams = {}): Account =>
    ({
        key: `descriptor${index}-${symbol}-${deviceState}`,
        deviceState,
        symbol,
        index,
        accountType: 'normal',
        formattedBalance: balance,
        visible: isVisible,
        tokens,
    }) as unknown as Account;

// A current rate carries the dollar rate too; in dollars the two are the same number.
const mockRate = (
    symbol: Account['symbol'],
    rate: number,
    contract?: TokenAddress,
    currency: BaseCurrencyCode = 'usd',
    usdRate: number | undefined = currency === 'usd' ? rate : undefined,
) => ({
    [getFiatRateKey(symbol, currency, contract)]: { rate, usdRate },
});

type MockStateParams = {
    accounts: Account[];
    enabledNetworks?: Account['symbol'][];
    hasBitcoinOnlyFirmware?: boolean;
    isPortfolioTracker?: boolean;
    rates?: Record<string, { rate: number; usdRate?: number }>;
    knownTokens?: TokenAddress[];
    hiddenTokens?: TokenAddress[];
    areSmallBalancesShown?: boolean;
    grouping?: HomeAssetsTableGrouping;
    shownTokens?: TokenAddress[];
    localCurrency?: BaseCurrencyCode;
    stakingPositions?: Partial<Record<AccountKey, readonly StakingPosition[]>>;
};

const createState = ({
    accounts,
    enabledNetworks = [BTC, ETH, POL],
    hasBitcoinOnlyFirmware = false,
    isPortfolioTracker = false,
    rates = {},
    knownTokens = [USDC_ON_ETH, USDC_ON_POL],
    hiddenTokens = [],
    areSmallBalancesShown = true,
    grouping = 'default',
    shownTokens = [],
    localCurrency = 'usd',
    stakingPositions = {},
}: MockStateParams): AssetTableState => {
    const definitions = {
        coin: { data: knownTokens, hide: hiddenTokens, show: shownTokens },
    };

    return {
        earn: {
            staking: mockStakingState({
                descriptors: [ETH_STAKING_PRODUCT, ADA_STAKING_PRODUCT, TRX_STAKING_PRODUCT],
                positions: stakingPositions,
            }),
        },
        device: {
            selectedDevice: {
                key: DEVICE_KEY,
                id: isPortfolioTracker ? PORTFOLIO_TRACKER_DEVICE_ID : undefined,
                state: { staticSessionId: ALICE },
                firmwareType: hasBitcoinOnlyFirmware
                    ? FirmwareType.BitcoinOnly
                    : FirmwareType.Universal,
            },
        },
        wallet: {
            accounts,
            settings: {
                enabledNetworks,
                localCurrency,
                areHomeAssetSmallBalancesShown: areSmallBalancesShown,
                homeAssetsTableGrouping: grouping,
            },
            fiat: { current: rates, lastWeek: {}, historic: {} },
        },
        tokenDefinitions: { [ETH]: definitions, [POL]: definitions, [DSOL]: definitions },
        networks: {
            [BTC]: { symbol: BTC, name: 'Bitcoin' },
            [ETH]: { symbol: ETH, name: 'Ethereum' },
            [POL]: { symbol: POL, name: 'Polygon PoS' },
            [DSOL]: { symbol: DSOL, name: 'Solana Devnet' },
            [ADA]: { symbol: ADA, name: 'Cardano' },
            [TRX]: { symbol: TRX, name: 'Tron' },
        },
    } as unknown as AssetTableState;
};

const selectHomeAssetRowKeys = (state: AssetTableState) =>
    selectShownWalletAssetKeys(state, DEVICE_KEY);

describe('the rows the table is given', () => {
    it('lists one key per asset and network', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' }],
                }),
                mockAccount({ symbol: BTC, index: 1 }),
            ],
        });

        expect(selectHomeAssetRowKeys(state)).toEqual(
            expect.arrayContaining([
                `${ALICE}/eth/`,
                `${ALICE}/eth/${USDC_ON_ETH}`,
                `${ALICE}/btc/`,
            ]),
        );
    });

    it('puts the most valuable assetAccount first, each network on its own', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    balance: '2',
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '2400' }],
                }),
                mockAccount({
                    symbol: POL,
                    index: 1,
                    balance: '10',
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_POL, balance: '720' }],
                }),
            ],
            rates: {
                ...mockRate(ETH, 3000),
                ...mockRate(POL, 0.5),
                ...mockRate(ETH, 1, USDC_ON_ETH),
                ...mockRate(POL, 1, USDC_ON_POL),
            },
        });

        expect(selectHomeAssetRowKeys(state)).toEqual([
            `${ALICE}/eth/`,
            `${ALICE}/eth/${USDC_ON_ETH}`,
            `${ALICE}/pol/${USDC_ON_POL}`,
            `${ALICE}/pol/`,
        ]);
    });

    it('ranks a small assetAccount by its own value, not by what the asset is worth in total', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    balance: '1',
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '5000' }],
                }),
                mockAccount({
                    symbol: POL,
                    index: 1,
                    balance: '0',
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_POL, balance: '1' }],
                }),
            ],
            rates: {
                ...mockRate(ETH, 2000),
                ...mockRate(POL, 0.5),
                ...mockRate(ETH, 1, USDC_ON_ETH),
                ...mockRate(POL, 1, USDC_ON_POL),
            },
        });

        expect(selectHomeAssetRowKeys(state)).toEqual([
            `${ALICE}/eth/${USDC_ON_ETH}`,
            `${ALICE}/eth/`,
            `${ALICE}/pol/${USDC_ON_POL}`,
        ]);
    });

    it('leaves out a coin with nothing on it, priced or not, but keeps the tokens held beside it', () => {
        const stateWithAnEmptyCoin = (rates: MockStateParams['rates']) =>
            createState({
                accounts: [
                    mockAccount({ symbol: BTC, balance: '2' }),
                    mockAccount({
                        symbol: ETH,
                        index: 1,
                        balance: '0',
                        tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' }],
                    }),
                ],
                rates,
            });

        const priced = stateWithAnEmptyCoin({
            ...mockRate(BTC, 1),
            ...mockRate(ETH, 1),
            ...mockRate(ETH, 1, USDC_ON_ETH),
        });

        expect(selectHomeAssetRowKeys(priced)).toEqual([
            `${ALICE}/eth/${USDC_ON_ETH}`,
            `${ALICE}/btc/`,
        ]);
        expect(selectHomeAssetRowKeys(stateWithAnEmptyCoin(mockRate(BTC, 1)))).toEqual([
            `${ALICE}/btc/`,
            `${ALICE}/eth/${USDC_ON_ETH}`,
        ]);
        expect(selectSmallBalanceSummary(priced, DEVICE_KEY)).toBeUndefined();
    });

    it('leaves out a network the user has not enabled', () => {
        const state = createState({
            accounts: [mockAccount({ symbol: BTC })],
            enabledNetworks: [ETH],
        });

        expect(selectHomeAssetRowKeys(state)).toEqual([]);
    });

    it('keeps a network the user has not enabled in the Portfolio Tracker', () => {
        const state = createState({
            accounts: [
                mockAccount({ symbol: BTC }),
                mockAccount({
                    symbol: ETH,
                    balance: '0',
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' }],
                }),
            ],
            enabledNetworks: [],
            hiddenTokens: [USDC_ON_ETH],
            isPortfolioTracker: true,
        });

        expect(selectHomeAssetRowKeys(state)).toEqual([
            getWalletAssetKey({ deviceState: ALICE, networkSymbol: BTC }),
        ]);
        expect(selectHiddenAssetKeys(state, 'hiddenByUser', undefined, DEVICE_KEY)).toEqual([
            getWalletAssetKey({
                deviceState: ALICE,
                networkSymbol: ETH,
                contractAddress: USDC_ON_ETH,
            }),
        ]);
    });

    it('leaves out a network the device cannot use, enabled or not', () => {
        const state = createState({
            accounts: [
                mockAccount({ symbol: BTC }),
                mockAccount({
                    symbol: ETH,
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' }],
                }),
            ],
            hiddenTokens: [USDC_ON_ETH],
            hasBitcoinOnlyFirmware: true,
        });

        expect(selectHomeAssetRowKeys(state)).toEqual([
            getWalletAssetKey({ deviceState: ALICE, networkSymbol: BTC }),
        ]);
        expect(selectHiddenAssetKeys(state, 'hiddenByUser', undefined, DEVICE_KEY)).toEqual([]);
    });

    it('leaves out a token nothing vouches for', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    tokens: [
                        { symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' },
                        { contract: UNKNOWN_TOKEN, balance: '999999' },
                    ],
                }),
            ],
        });

        expect(selectHomeAssetRowKeys(state)).not.toContain(`${ALICE}/eth/${UNKNOWN_TOKEN}`);
    });

    it('leaves out a token the user hid', () => {
        const state = createState({
            accounts: [
                mockAccount({ tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' }] }),
            ],
            hiddenTokens: [USDC_ON_ETH],
        });

        expect(selectHomeAssetRowKeys(state)).not.toContain(`${ALICE}/eth/${USDC_ON_ETH}`);
    });

    it('keeps a token the user asked to see, definition or not', () => {
        const state = createState({
            accounts: [mockAccount({ tokens: [{ contract: UNKNOWN_TOKEN, balance: '10' }] })],
            shownTokens: [UNKNOWN_TOKEN],
        });

        expect(selectHomeAssetRowKeys(state)).toContain(`${ALICE}/eth/${UNKNOWN_TOKEN}`);
    });

    it('keeps the tokens of a network that has no definitions at all', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: DSOL,
                    tokens: [{ contract: UNKNOWN_TOKEN, balance: '3' }],
                }),
            ],
            enabledNetworks: [DSOL],
            knownTokens: [],
        });

        expect(selectHomeAssetRowKeys(state)).toContain(`${ALICE}/dsol/${UNKNOWN_TOKEN}`);
    });

    it('leaves out an account the user hid', () => {
        const state = createState({
            accounts: [mockAccount({ symbol: BTC, isVisible: false })],
        });

        expect(selectHomeAssetRowKeys(state)).toEqual([]);
    });

    it('leaves out another wallet’s assets', () => {
        const state = createState({
            accounts: [mockAccount({ deviceState: BOB, symbol: BTC })],
        });

        expect(selectHomeAssetRowKeys(state)).toEqual([]);
    });

    const bitcoin = mockAccount({ symbol: BTC, index: 0, balance: '1' });
    const ethereum = mockAccount({ symbol: ETH, index: 1, balance: '1' });
    const bitcoinKey = getWalletAssetKey({ deviceState: ALICE, networkSymbol: BTC });
    const ethereumKey = getWalletAssetKey({ deviceState: ALICE, networkSymbol: ETH });
    // Bitcoin outranks Ethereum until Ethereum's balance is written up.
    const twoAssetRates = { ...mockRate(BTC, 100000), ...mockRate(ETH, 3000) };

    const stateWithEthereumBalance = (balance: string) =>
        createState({
            accounts: [bitcoin, { ...ethereum, formattedBalance: balance }],
            rates: twoAssetRates,
        });

    it('hands back the same list when one balance changes but the order does not', () => {
        const before = stateWithEthereumBalance('1');
        const after = stateWithEthereumBalance('2');

        const keysBefore = selectShownWalletAssetKeys(before, DEVICE_KEY);
        const keysAfter = selectShownWalletAssetKeys(after, DEVICE_KEY);

        expect(selectWalletAssetAmount(before, ethereumKey, undefined, DEVICE_KEY)).toBe('1');
        expect(selectWalletAssetAmount(after, ethereumKey, undefined, DEVICE_KEY)).toBe('2');
        expect(keysAfter).toBe(keysBefore);
    });

    it('hands back a new list when a balance change reorders it', () => {
        expect(selectShownWalletAssetKeys(stateWithEthereumBalance('1'), DEVICE_KEY)).toEqual([
            bitcoinKey,
            ethereumKey,
        ]);
        expect(selectShownWalletAssetKeys(stateWithEthereumBalance('100'), DEVICE_KEY)).toEqual([
            ethereumKey,
            bitcoinKey,
        ]);
    });

    it('reports the same amount for an asset a write did not touch', () => {
        const untouched = mockAccount({ symbol: BTC, index: 0 });
        const written = mockAccount({ symbol: ETH, index: 1, balance: '1' });

        const before = selectWalletAssetAmount(
            createState({ accounts: [untouched, written] }),
            bitcoinKey,
            undefined,
            DEVICE_KEY,
        );
        const after = selectWalletAssetAmount(
            createState({ accounts: [untouched, { ...written, formattedBalance: '2' }] }),
            bitcoinKey,
            undefined,
            DEVICE_KEY,
        );

        expect(after).toBe(before);
    });
});

describe('the work a rate write costs', () => {
    it('does no arithmetic when a rate it does not use is rewritten', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    balance: '2',
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '0.5' }],
                }),
                mockAccount({ symbol: BTC, index: 1, balance: '1' }),
            ],
            rates: {
                ...mockRate(BTC, 100000),
                ...mockRate(ETH, 3000),
                ...mockRate(ETH, 1, USDC_ON_ETH),
            },
        });

        selectDisplayedWalletAssetKeys(state, undefined, DEVICE_KEY);
        selectSmallBalanceSummary(state, DEVICE_KEY);
        selectHomeAssetTotals(state, DEVICE_KEY);

        // What a fetch of some other ticker writes: a new fiat state, every price the same.
        const touched = {
            ...state,
            wallet: {
                ...state.wallet,
                fiat: {
                    ...state.wallet.fiat,
                    current: {
                        ...state.wallet.fiat.current,
                        [getFiatRateKey(POL, 'usd')]: { rate: 1, usdRate: 1, isLoading: true },
                    },
                },
            },
        } as unknown as AssetTableState;
        const times = jest.spyOn(BigNumber.prototype, 'times');

        selectDisplayedWalletAssetKeys(touched, undefined, DEVICE_KEY);
        selectSmallBalanceSummary(touched, DEVICE_KEY);
        selectHomeAssetTotals(touched, DEVICE_KEY);

        expect(times).not.toHaveBeenCalled();
        times.mockRestore();
    });
});

describe('the total over the wallet', () => {
    const state = createState({
        accounts: [
            mockAccount({ symbol: ETH, balance: '2' }),
            mockAccount({ symbol: BTC, index: 1, balance: '0.5' }),
        ],
        rates: { ...mockRate(ETH, 3000), ...mockRate(BTC, 100000) },
    });
    const ethereumKey = getWalletAssetKey({ deviceState: ALICE, networkSymbol: ETH });
    const bitcoinKey = getWalletAssetKey({ deviceState: ALICE, networkSymbol: BTC });
    const cardanoKey = getWalletAssetKey({ deviceState: ALICE, networkSymbol: ADA });

    it('adds up every asset of the wallet', () => {
        expect(selectHomeAssetTotals(state, DEVICE_KEY).fiatValue?.toFixed()).toBe('56000');
    });

    it('prices each asset on its own', () => {
        expect(selectWalletAssetFiatValue(state, ethereumKey, DEVICE_KEY)?.toFixed()).toBe('6000');
        expect(selectWalletAssetFiatValue(state, bitcoinKey, DEVICE_KEY)?.toFixed()).toBe('50000');
    });

    it('lists the accounts of the asset network that can sign and verify messages', () => {
        const tokenKey = getWalletAssetKey({
            deviceState: ALICE,
            networkSymbol: ETH,
            contractAddress: USDC_ON_ETH,
        });
        const solanaKey = getWalletAssetKey({ deviceState: ALICE, networkSymbol: DSOL });
        const stateWithSigners = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    tokens: [{ contract: USDC_ON_ETH, balance: '1', symbol: 'USDC' }],
                }),
                mockAccount({ symbol: ETH, index: 1 }),
                mockAccount({ symbol: BTC }),
                mockAccount({ symbol: DSOL }),
            ],
            enabledNetworks: [BTC, ETH, DSOL],
        });

        expect(
            selectWalletAssetSignVerifyAccounts(
                stateWithSigners,
                tokenKey,
                undefined,
                DEVICE_KEY,
            ).map(({ index }) => index),
        ).toEqual([0, 1]);
        expect(
            selectWalletAssetSignVerifyAccounts(stateWithSigners, solanaKey, undefined, DEVICE_KEY),
        ).toEqual([]);
    });

    it('separates available, earning and unstaking balances', () => {
        const visible = mockAccount({ symbol: ETH, balance: '1' });
        const hidden = mockAccount({ symbol: ETH, index: 1, balance: '10', isVisible: false });
        const staked = createState({
            accounts: [visible, hidden],
            stakingPositions: {
                [visible.key]: [
                    mockStakingPosition({
                        balances: balances({
                            staked: amount('1000000000000000000'),
                            pending: amount('750000000000000000'),
                            unstaking: amount('250000000000000000'),
                        }),
                    }),
                ],
                [hidden.key]: [
                    mockStakingPosition({
                        balances: balances({ staked: amount('10000000000000000000') }),
                    }),
                ],
            },
            rates: mockRate(ETH, 3000),
        });

        expect(selectWalletAssetAmount(staked, ethereumKey, undefined, DEVICE_KEY)).toBe('3');
        expect(selectWalletAssetAvailableAmount(staked, ethereumKey, undefined, DEVICE_KEY)).toBe(
            '1',
        );
        expect(selectWalletAssetStakingAmount(staked, ethereumKey, DEVICE_KEY)).toBe('1.75');
        expect(
            selectWalletAssetStakingRatio(staked, ethereumKey, undefined, DEVICE_KEY),
        ).toBeCloseTo(1.75 / 3);
        expect(selectWalletAssetUnstakingAmount(staked, ethereumKey, DEVICE_KEY)).toBe('0.25');
        expect(
            selectWalletAssetUnstakingRatio(staked, ethereumKey, undefined, DEVICE_KEY),
        ).toBeCloseTo(0.25 / 3);
        expect(selectWalletAssetFiatValue(staked, ethereumKey, DEVICE_KEY)?.toFixed()).toBe('9000');
    });

    it('counts unstaking and withdrawable TRX as unstaking', () => {
        const account = mockAccount({ symbol: TRX, balance: '10' });
        const unstaking = createState({
            accounts: [account],
            enabledNetworks: [TRX],
            rates: mockRate(TRX, 1),
            stakingPositions: {
                [account.key]: [
                    mockStakingPosition({
                        productId: TRX_STAKING_PRODUCT.id,
                        balances: balances({
                            staked: amount('60000000'),
                            unstaking: amount('25000000'),
                            withdrawable: amount('15000000'),
                            rewards: amount('2000000'),
                        }),
                    }),
                ],
            },
        });
        const tronKey = getWalletAssetKey({ deviceState: ALICE, networkSymbol: TRX });

        expect(selectWalletAssetAmount(unstaking, tronKey, undefined, DEVICE_KEY)).toBe('110');
        expect(selectWalletAssetFiatValue(unstaking, tronKey, DEVICE_KEY)?.toFixed()).toBe('110');
        expect(selectWalletAssetStakingAmount(unstaking, tronKey, DEVICE_KEY)).toBe('60');
        expect(selectWalletAssetAvailableAmount(unstaking, tronKey, undefined, DEVICE_KEY)).toBe(
            '10',
        );
        expect(
            selectWalletAssetStakingRatio(unstaking, tronKey, undefined, DEVICE_KEY),
        ).toBeCloseTo(60 / 110);
        expect(selectWalletAssetUnstakingAmount(unstaking, tronKey, DEVICE_KEY)).toBe('40');
        expect(
            selectWalletAssetUnstakingRatio(unstaking, tronKey, undefined, DEVICE_KEY),
        ).toBeCloseTo(40 / 110);
    });

    it('counts a liquid Cardano stake in the balance the account already holds', () => {
        const delegating = mockAccount({ symbol: ADA, balance: '3' });
        const idle = mockAccount({ symbol: ADA, index: 1, balance: '1' });
        const delegated = createState({
            accounts: [delegating, idle],
            stakingPositions: {
                [delegating.key]: [
                    mockStakingPosition({
                        productId: ADA_STAKING_PRODUCT.id,
                        lockup: 'liquid',
                        balances: balances({ staked: amount('3000000') }),
                        unlocks: [],
                        operations: ['unstake', 'claim', 'vote'],
                    }),
                ],
            },
            enabledNetworks: [ADA],
        });

        expect(selectWalletAssetAmount(delegated, cardanoKey, undefined, DEVICE_KEY)).toBe('4');
        expect(selectWalletAssetAvailableAmount(delegated, cardanoKey, undefined, DEVICE_KEY)).toBe(
            '1',
        );
        expect(selectWalletAssetStakingAmount(delegated, cardanoKey, DEVICE_KEY)).toBe('3');
        expect(
            selectWalletAssetStakingRatio(delegated, cardanoKey, undefined, DEVICE_KEY),
        ).toBeCloseTo(3 / 4);
    });

    it('says nothing at all while no asset of the wallet can be priced', () => {
        const unpriced = createState({
            accounts: [mockAccount({ symbol: ETH, balance: '2' })],
        });

        expect(selectHomeAssetTotals(unpriced, DEVICE_KEY).fiatValue).toBeUndefined();
        expect(selectWalletAssetFiatValue(unpriced, ethereumKey, DEVICE_KEY)).toBeUndefined();
    });

    it('is zero, and so is its change, once the wallet holds nothing', () => {
        const empty = createState({
            accounts: [mockAccount({ symbol: ETH, balance: '0' })],
            rates: mockRate(ETH, 3000),
        });
        const { fiatValue, weekChange, weekChangePercent } = selectHomeAssetTotals(
            empty,
            DEVICE_KEY,
        );

        expect(fiatValue?.toFixed()).toBe('0');
        expect(weekChange?.toFixed()).toBe('0');
        expect(weekChangePercent?.toFixed()).toBe('0');
    });

    it('says nothing about a week ago when no rate for it is known', () => {
        expect(selectHomeAssetTotals(state, DEVICE_KEY).weekChange).toBeUndefined();
    });
});

describe('the ticker of an asset', () => {
    const state = createState({
        accounts: [
            mockAccount({
                tokens: [
                    { contract: USDC_ON_ETH, balance: '1', symbol: 'USDC' },
                    { contract: UNKNOWN_TOKEN, balance: '1' },
                ],
            }),
        ],
        shownTokens: [UNKNOWN_TOKEN],
    });
    const tokenKey = (contractAddress: TokenAddress) =>
        getWalletAssetKey({ deviceState: ALICE, networkSymbol: ETH, contractAddress });

    it('is the token’s own ticker', () => {
        expect(
            selectWalletAssetTokenSymbol(state, tokenKey(USDC_ON_ETH), undefined, DEVICE_KEY),
        ).toBe('USDC');
    });

    it('is nothing for a token without one or for the network coin', () => {
        expect(
            selectWalletAssetTokenSymbol(state, tokenKey(UNKNOWN_TOKEN), undefined, DEVICE_KEY),
        ).toBeNull();
        expect(
            selectWalletAssetTokenSymbol(
                state,
                getWalletAssetKey({ deviceState: ALICE, networkSymbol: ETH }),
                undefined,
                DEVICE_KEY,
            ),
        ).toBeNull();
    });
});

describe('the networks the table can be grouped by', () => {
    const bitcoin = mockAccount({ symbol: BTC, index: 0, balance: '1' });
    const ethereum = mockAccount({ symbol: ETH, index: 1, balance: '1' });
    const bitcoinKey = getWalletAssetKey({ deviceState: ALICE, networkSymbol: BTC });
    const ethereumKey = getWalletAssetKey({ deviceState: ALICE, networkSymbol: ETH });
    // Bitcoin outranks Ethereum until Ethereum's balance is written up.
    const rates = { ...mockRate(BTC, 100000), ...mockRate(ETH, 3000) };

    const stateWithEthereumBalance = (balance: string) =>
        createState({
            accounts: [bitcoin, { ...ethereum, formattedBalance: balance }],
            rates,
        });

    it('lists the networks held, the most valuable first', () => {
        expect(
            selectDisplayedNetworkSymbols(stateWithEthereumBalance('1'), undefined, DEVICE_KEY),
        ).toEqual([BTC, ETH]);
    });

    it('hands back the same networks and rows when a balance changes but the order does not', () => {
        const before = stateWithEthereumBalance('1');
        const after = stateWithEthereumBalance('2');

        const symbolsBefore = selectDisplayedNetworkSymbols(before, undefined, DEVICE_KEY);
        // Every section asks, as the table does: reselect keeps one previous result per selector,
        // not one per argument, so asking for a single network would hide a cross-argument miss.
        const rowsBefore = [BTC, ETH].map(symbol =>
            selectDisplayedWalletAssetKeysOfNetwork(before, symbol, undefined, DEVICE_KEY),
        );
        const rowsAfter = [BTC, ETH].map(symbol =>
            selectDisplayedWalletAssetKeysOfNetwork(after, symbol, undefined, DEVICE_KEY),
        );

        expect(selectWalletAssetAmount(after, ethereumKey, undefined, DEVICE_KEY)).toBe('2');
        expect(selectDisplayedNetworkSymbols(after, undefined, DEVICE_KEY)).toBe(symbolsBefore);
        expect(rowsAfter[0]).toBe(rowsBefore[0]);
        expect(rowsAfter[1]).toBe(rowsBefore[1]);
    });

    it('hands back a new list when a balance change reorders the networks', () => {
        expect(
            selectDisplayedNetworkSymbols(stateWithEthereumBalance('100'), undefined, DEVICE_KEY),
        ).toEqual([ETH, BTC]);
    });

    it('gives each network only the rows held on it', () => {
        const state = stateWithEthereumBalance('1');

        expect(selectDisplayedWalletAssetKeysOfNetwork(state, BTC, undefined, DEVICE_KEY)).toEqual([
            bitcoinKey,
        ]);
        expect(selectDisplayedWalletAssetKeysOfNetwork(state, ETH, undefined, DEVICE_KEY)).toEqual([
            ethereumKey,
        ]);
    });

    it('is worth what the rows held on it are worth', () => {
        const state = createState({
            accounts: [
                bitcoin,
                mockAccount({
                    symbol: ETH,
                    index: 1,
                    balance: '1',
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '500' }],
                }),
            ],
            rates: { ...rates, ...mockRate(ETH, 1, USDC_ON_ETH) },
        });

        expect(selectNetworkFiatValue(state, BTC, DEVICE_KEY)).toBe('100000');
        expect(selectNetworkFiatValue(state, ETH, DEVICE_KEY)).toBe('3500');
    });

    it('says nothing about what a network is worth while nothing it holds can be priced', () => {
        const state = createState({
            accounts: [bitcoin, { ...ethereum, formattedBalance: '1' }],
            rates: { ...mockRate(BTC, 100000) },
        });

        expect(selectNetworkFiatValue(state, BTC, DEVICE_KEY)).toBe('100000');
        expect(selectNetworkFiatValue(state, ETH, DEVICE_KEY)).toBeUndefined();
    });
});

describe('the tokens the table leaves out', () => {
    const stateWithBitcoinBalance = (balance: string) =>
        createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    tokens: [
                        { symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' },
                        { symbol: 'bad', contract: UNKNOWN_TOKEN, balance: '5' },
                    ],
                }),
                mockAccount({ symbol: BTC, index: 1, balance }),
            ],
            hiddenTokens: [USDC_ON_ETH],
        });

    it('tells apart what the user hid from what nothing vouches for', () => {
        const state = stateWithBitcoinBalance('1');

        expect(selectHiddenAssetKeys(state, 'hiddenByUser', undefined, DEVICE_KEY)).toEqual([
            `${ALICE}/eth/${USDC_ON_ETH}`,
        ]);
        expect(selectHiddenAssetKeys(state, 'unrecognized', undefined, DEVICE_KEY)).toEqual([
            `${ALICE}/eth/${UNKNOWN_TOKEN}`,
        ]);
    });

    it("lists one account's hidden tokens with what that account holds of them", () => {
        const first = mockAccount({
            symbol: ETH,
            tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' }],
        });
        const second = mockAccount({
            symbol: ETH,
            index: 1,
            tokens: [
                { symbol: 'usdc', contract: USDC_ON_ETH, balance: '5' },
                { symbol: 'bad', contract: UNKNOWN_TOKEN, balance: '5' },
            ],
        });
        const state = createState({ accounts: [first, second], hiddenTokens: [USDC_ON_ETH] });
        const usdc = getWalletAssetKey({
            deviceState: ALICE,
            networkSymbol: ETH,
            contractAddress: USDC_ON_ETH,
        });

        expect(selectHiddenAssetKeys(state, 'hiddenByUser', first.key, DEVICE_KEY)).toEqual([usdc]);
        expect(selectHiddenAssetKeys(state, 'unrecognized', first.key, DEVICE_KEY)).toEqual([]);
        expect(selectHiddenAssetAmount(state, usdc, first.key, DEVICE_KEY)).toBe('10');
        expect(selectWalletAssetAmount(state, usdc, true, DEVICE_KEY)).toBe('15');
    });

    it('hands back the same lists when a balance elsewhere changes', () => {
        const before = stateWithBitcoinBalance('1');
        const after = stateWithBitcoinBalance('2');

        // Both groups ask, as the page does: reselect keeps one previous result per selector,
        // not one per argument, so asking for a single reason would hide a cross-argument miss.
        const byUserBefore = selectHiddenAssetKeys(before, 'hiddenByUser', undefined, DEVICE_KEY);
        const unrecognizedBefore = selectHiddenAssetKeys(
            before,
            'unrecognized',
            undefined,
            DEVICE_KEY,
        );

        expect(selectHiddenAssetKeys(after, 'hiddenByUser', undefined, DEVICE_KEY)).toBe(
            byUserBefore,
        );
        expect(selectHiddenAssetKeys(after, 'unrecognized', undefined, DEVICE_KEY)).toBe(
            unrecognizedBefore,
        );
    });

    it('puts the most valuable hidden token first, and settles a tie on what is held', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    tokens: [
                        { symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' },
                        { symbol: 'bad', contract: UNKNOWN_TOKEN, balance: '5' },
                    ],
                }),
                mockAccount({
                    symbol: POL,
                    index: 1,
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_POL, balance: '1000' }],
                }),
            ],
            rates: mockRate(ETH, 1, USDC_ON_ETH),
            hiddenTokens: [USDC_ON_ETH, USDC_ON_POL],
        });

        // Only the Ethereum one can be priced, so it leads; the other falls back to its balance.
        expect(selectHiddenAssetKeys(state, 'hiddenByUser', undefined, DEVICE_KEY)).toEqual([
            `${ALICE}/eth/${USDC_ON_ETH}`,
            `${ALICE}/pol/${USDC_ON_POL}`,
        ]);
    });

    it('still describes a hidden token, priced, for its own screen', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' }],
                }),
            ],
            rates: mockRate(ETH, 1, USDC_ON_ETH),
            hiddenTokens: [USDC_ON_ETH],
        });
        const assetKey = getWalletAssetKey({
            deviceState: ALICE,
            networkSymbol: ETH,
            contractAddress: USDC_ON_ETH,
        });

        expect(selectWalletAssetNetworkSymbol(state, assetKey, undefined, DEVICE_KEY)).toBe(ETH);
        expect(selectWalletAssetContractAddress(state, assetKey, undefined, DEVICE_KEY)).toBe(
            USDC_ON_ETH,
        );
        expect(selectWalletAssetFiatValue(state, assetKey, DEVICE_KEY)?.toFixed()).toBe('10');
    });

    it('describes a token held at zero for its own screen, but lists it nowhere', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '0' }],
                }),
            ],
            rates: mockRate(ETH, 1, USDC_ON_ETH),
        });
        const assetKey = getWalletAssetKey({
            deviceState: ALICE,
            networkSymbol: ETH,
            contractAddress: USDC_ON_ETH,
        });

        expect(selectListedWalletAssetNetworkSymbol(state, assetKey, DEVICE_KEY)).toBe(ETH);
        expect(selectListedWalletAssetContractAddress(state, assetKey, DEVICE_KEY)).toBe(
            USDC_ON_ETH,
        );
        expect(selectListedWalletAssetAmount(state, assetKey, DEVICE_KEY)).toBe('0');
        expect(
            selectWalletAssetNetworkSymbol(state, assetKey, undefined, DEVICE_KEY),
        ).toBeUndefined();
        expect(selectHomeAssetRowKeys(state)).not.toContain(assetKey);
        expect(selectHiddenAssetKeys(state, 'hiddenByUser', undefined, DEVICE_KEY)).toEqual([]);
        expect(selectHiddenAssetKeys(state, 'unrecognized', undefined, DEVICE_KEY)).toEqual([]);
    });

    it('has no screen for a token at zero that nothing vouches for', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    tokens: [{ symbol: 'scam', contract: UNKNOWN_TOKEN, balance: '0' }],
                }),
            ],
        });
        const assetKey = getWalletAssetKey({
            deviceState: ALICE,
            networkSymbol: ETH,
            contractAddress: UNKNOWN_TOKEN,
        });

        expect(selectListedWalletAssetNetworkSymbol(state, assetKey, DEVICE_KEY)).toBeUndefined();
    });

    it('has no screen for a token at zero that the user hid', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '0' }],
                }),
            ],
            hiddenTokens: [USDC_ON_ETH],
        });
        const assetKey = getWalletAssetKey({
            deviceState: ALICE,
            networkSymbol: ETH,
            contractAddress: USDC_ON_ETH,
        });

        expect(selectListedWalletAssetNetworkSymbol(state, assetKey, DEVICE_KEY)).toBeUndefined();
    });

    it('says why a token is hidden, and nothing for one that is shown', () => {
        const state = stateWithBitcoinBalance('1');
        const getTokenKey = (contractAddress: TokenAddress) =>
            getWalletAssetKey({ deviceState: ALICE, networkSymbol: ETH, contractAddress });

        expect(selectWalletAssetHiddenReason(state, getTokenKey(USDC_ON_ETH), DEVICE_KEY)).toBe(
            'hiddenByUser',
        );
        expect(selectWalletAssetHiddenReason(state, getTokenKey(UNKNOWN_TOKEN), DEVICE_KEY)).toBe(
            'unrecognized',
        );
        expect(
            selectWalletAssetHiddenReason(
                state,
                getWalletAssetKey({ deviceState: ALICE, networkSymbol: BTC }),
                DEVICE_KEY,
            ),
        ).toBeUndefined();
    });

    it('leaves out a hidden token on a network the user has not enabled', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: POL,
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_POL, balance: '10' }],
                }),
            ],
            enabledNetworks: [BTC, ETH],
            hiddenTokens: [USDC_ON_POL],
        });

        expect(selectHiddenAssetKeys(state, 'hiddenByUser', undefined, DEVICE_KEY)).toEqual([]);
    });
});

describe('the hidden token count', () => {
    it('counts hidden and unrecognized tokens together', () => {
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    tokens: [
                        { symbol: 'usdc', contract: USDC_ON_ETH, balance: '5' },
                        { symbol: 'bad', contract: UNKNOWN_TOKEN, balance: '5' },
                    ],
                }),
            ],
            hiddenTokens: [USDC_ON_ETH],
        });

        expect(selectHiddenWalletAssetCount(state, DEVICE_KEY)).toBe(2);
    });
});

describe('the small balances the switch hides', () => {
    // Bitcoin is worth $2 here, the Ethereum token 50c: one is small, the other is not.
    const stateWithSmallBalances = (areSmallBalancesShown: boolean) =>
        createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    balance: '0',
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '0.5' }],
                }),
                mockAccount({ symbol: BTC, index: 1, balance: '2' }),
            ],
            rates: {
                ...mockRate(BTC, 1),
                ...mockRate(ETH, 1),
                ...mockRate(ETH, 1, USDC_ON_ETH),
            },
            areSmallBalancesShown,
        });

    it('draws every row while the switch is on', () => {
        expect(
            selectDisplayedWalletAssetKeys(stateWithSmallBalances(true), undefined, DEVICE_KEY),
        ).toEqual([`${ALICE}/btc/`, `${ALICE}/eth/${USDC_ON_ETH}`]);
    });

    it('leaves out what is worth under a dollar while the switch is off', () => {
        const state = stateWithSmallBalances(false);

        expect(selectDisplayedWalletAssetKeys(state, undefined, DEVICE_KEY)).toEqual([
            `${ALICE}/btc/`,
        ]);
        // What the wallet holds is unchanged — only what the table draws is.
        expect(selectShownWalletAssetKeys(state, DEVICE_KEY)).toHaveLength(2);
    });

    it('leaves the wallet total alone, hidden or not', () => {
        const shown = selectHomeAssetTotals(stateWithSmallBalances(true), DEVICE_KEY);
        const hidden = selectHomeAssetTotals(stateWithSmallBalances(false), DEVICE_KEY);

        expect(shown.fiatValue?.toFixed()).toBe('2.5');
        expect(hidden.fiatValue?.toFixed()).toBe('2.5');
    });

    it('says how many there are and what they come to', () => {
        const summary = selectSmallBalanceSummary(stateWithSmallBalances(true), DEVICE_KEY);

        expect(summary?.assetCount).toBe(1);
        expect(summary?.fiatValue.toFixed()).toBe('0.5');
    });

    it('counts nothing the table already leaves out', () => {
        // The hidden token is worth 50c, but it is hidden, so the switch must not speak for it.
        const state = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    balance: '2',
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '0.5' }],
                }),
            ],
            rates: { ...mockRate(ETH, 1), ...mockRate(ETH, 1, USDC_ON_ETH) },
            hiddenTokens: [USDC_ON_ETH],
        });

        expect(selectSmallBalanceSummary(state, DEVICE_KEY)).toBeUndefined();
    });

    describe('in a currency other than the dollar', () => {
        // A dollar is 20 CZK. The Ethereum token is worth 10 CZK, which is 50c; Bitcoin is worth $100.
        const stateInCzk = createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    balance: '0',
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' }],
                }),
                mockAccount({ symbol: BTC, index: 1, balance: '1' }),
            ],
            rates: {
                ...mockRate(BTC, 2000, undefined, 'czk', 100),
                ...mockRate(ETH, 1, undefined, 'czk', 0.05),
                ...mockRate(ETH, 1, USDC_ON_ETH, 'czk', 0.05),
            },
            localCurrency: 'czk',
            areSmallBalancesShown: false,
        });

        it('draws the line at a dollar, not at one of the currency', () => {
            expect(selectDisplayedWalletAssetKeys(stateInCzk, undefined, DEVICE_KEY)).toEqual([
                `${ALICE}/btc/`,
            ]);
        });

        it('still says what they come to in the chosen currency', () => {
            expect(selectSmallBalanceSummary(stateInCzk, DEVICE_KEY)?.fiatValue.toFixed()).toBe(
                '10',
            );
        });

        it('hides nothing until a dollar can be converted, which is the safe way round', () => {
            // Rates in crowns, but no dollar rate beside any of them yet.
            const state = createState({
                accounts: [
                    mockAccount({
                        symbol: ETH,
                        balance: '0',
                        tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '10' }],
                    }),
                ],
                rates: {
                    ...mockRate(ETH, 1, undefined, 'czk'),
                    ...mockRate(ETH, 1, USDC_ON_ETH, 'czk'),
                },
                localCurrency: 'czk',
                areSmallBalancesShown: false,
            });

            expect(selectDisplayedWalletAssetKeys(state, undefined, DEVICE_KEY)).toHaveLength(1);
            expect(selectSmallBalanceSummary(state, DEVICE_KEY)).toBeUndefined();
        });
    });

    describe('an asset nothing can price', () => {
        // The shown token has no rate. Having no value, it has none to be under a dollar either.
        const stateWithAnUnpricedToken = (areSmallBalancesShown: boolean) =>
            createState({
                accounts: [
                    mockAccount({
                        symbol: ETH,
                        balance: '0.5',
                        tokens: [{ contract: UNKNOWN_TOKEN, balance: '999999' }],
                    }),
                    mockAccount({ symbol: BTC, index: 1, balance: '2' }),
                ],
                rates: { ...mockRate(BTC, 1), ...mockRate(ETH, 1) },
                shownTokens: [UNKNOWN_TOKEN],
                areSmallBalancesShown,
            });

        it('goes below everything that can be priced, even what is worth little', () => {
            expect(
                selectDisplayedWalletAssetKeys(
                    stateWithAnUnpricedToken(true),
                    undefined,
                    DEVICE_KEY,
                ),
            ).toEqual([`${ALICE}/btc/`, `${ALICE}/eth/`, `${ALICE}/eth/${UNKNOWN_TOKEN}`]);
        });

        it('is never a small balance, so the switch leaves it alone', () => {
            const state = stateWithAnUnpricedToken(false);

            // The coin, worth 50c, is small; the unpriced token is not.
            expect(selectDisplayedWalletAssetKeys(state, undefined, DEVICE_KEY)).toEqual([
                `${ALICE}/btc/`,
                `${ALICE}/eth/${UNKNOWN_TOKEN}`,
            ]);
            expect(selectSmallBalanceSummary(state, DEVICE_KEY)?.assetCount).toBe(1);
        });
    });

    it('says nothing when every balance is worth having', () => {
        const state = createState({
            accounts: [mockAccount({ symbol: BTC, balance: '2' })],
            rates: mockRate(BTC, 1),
        });

        expect(selectSmallBalanceSummary(state, DEVICE_KEY)).toBeUndefined();
    });
});

describe('the networks the table shows once small balances are off', () => {
    // Bitcoin is worth $2; Polygon holds 50c of coin and a 50c token, both small.
    const stateWithASmallOnlyNetwork = (areSmallBalancesShown: boolean) =>
        createState({
            accounts: [
                mockAccount({ symbol: BTC, balance: '2' }),
                mockAccount({
                    symbol: POL,
                    index: 1,
                    balance: '0.5',
                    tokens: [{ symbol: 'usdc', contract: USDC_ON_POL, balance: '0.5' }],
                }),
            ],
            rates: {
                ...mockRate(BTC, 1),
                ...mockRate(POL, 1),
                ...mockRate(POL, 1, USDC_ON_POL),
            },
            areSmallBalancesShown,
        });

    it('drops a network holding nothing but small balances, and brings it back', () => {
        expect(
            selectDisplayedNetworkSymbols(stateWithASmallOnlyNetwork(true), undefined, DEVICE_KEY),
        ).toEqual([BTC, POL]);
        expect(
            selectDisplayedNetworkSymbols(stateWithASmallOnlyNetwork(false), undefined, DEVICE_KEY),
        ).toEqual([BTC]);
    });

    it('leaves what a network is worth alone, hidden or not', () => {
        // Ethereum holds $2.50: a $2 coin and a 50c token, one of them small.
        const stateWithBothSizes = (areSmallBalancesShown: boolean) =>
            createState({
                accounts: [
                    mockAccount({
                        symbol: ETH,
                        balance: '2',
                        tokens: [{ symbol: 'usdc', contract: USDC_ON_ETH, balance: '0.5' }],
                    }),
                ],
                rates: { ...mockRate(ETH, 1), ...mockRate(ETH, 1, USDC_ON_ETH) },
                areSmallBalancesShown,
            });

        expect(selectNetworkFiatValue(stateWithBothSizes(true), ETH, DEVICE_KEY)).toBe('2.5');
        expect(selectNetworkFiatValue(stateWithBothSizes(false), ETH, DEVICE_KEY)).toBe('2.5');
        // The small row is gone from the section even though the heading still counts it.
        expect(
            selectDisplayedWalletAssetKeysOfNetwork(
                stateWithBothSizes(false),
                ETH,
                undefined,
                DEVICE_KEY,
            ),
        ).toEqual([`${ALICE}/eth/`]);
    });
});

describe('the fold a long table shows', () => {
    const manyTokens = (count: number) =>
        Array.from(
            { length: count },
            (_, index) => `0x${(index + 1).toString(16).padStart(40, '0')}` as TokenAddress,
        );

    type TokenCounts = {
        eth: number;
        pol: number;
    };

    // Every token is worth $10, so none of them is a small balance.
    const stateWithTokenCounts = ({ eth, pol }: TokenCounts) => {
        const ethTokens = manyTokens(eth);
        const polTokens = manyTokens(pol);

        return createState({
            accounts: [
                mockAccount({
                    symbol: ETH,
                    balance: '0',
                    tokens: ethTokens.map(contract => ({ symbol: 'tkn', contract, balance: '10' })),
                }),
                mockAccount({
                    symbol: POL,
                    index: 1,
                    balance: '0',
                    tokens: polTokens.map(contract => ({ symbol: 'tkn', contract, balance: '10' })),
                }),
            ],
            rates: Object.assign(
                {},
                ...ethTokens.map(contract => mockRate(ETH, 1, contract)),
                ...polTokens.map(contract => mockRate(POL, 1, contract)),
            ),
            knownTokens: [...ethTokens, ...polTokens],
        });
    };

    it('says whether there is more than the limit to show, and only that', () => {
        // Thirty tokens: more than eight, fewer than a hundred.
        const state = stateWithTokenCounts({ eth: 30, pol: 0 });

        expect(selectIsHomeAssetTableFoldable(state, ROW_LIMIT, DEVICE_KEY)).toBe(true);
        expect(selectIsHomeAssetTableFoldable(state, 100, DEVICE_KEY)).toBe(false);
        expect(selectIsHomeAssetTableFoldable(state, undefined, DEVICE_KEY)).toBe(false);
        // Exactly the limit is not more than it.
        expect(
            selectIsHomeAssetTableFoldable(
                stateWithTokenCounts({ eth: 8, pol: 0 }),
                ROW_LIMIT,
                DEVICE_KEY,
            ),
        ).toBe(false);
    });

    it('shows only the first few of a longer list', () => {
        const state = stateWithTokenCounts({ eth: 30, pol: 0 });

        // Thirty tokens; the coins the accounts hold nothing of are left out.
        expect(selectDisplayedWalletAssetKeys(state, undefined, DEVICE_KEY)).toHaveLength(30);
        expect(selectDisplayedWalletAssetKeys(state, ROW_LIMIT, DEVICE_KEY)).toHaveLength(
            ROW_LIMIT,
        );
    });

    it('counts assets, not networks, and can leave a whole network out', () => {
        // Eight on Ethereum fill the fold exactly, so Polygon waits for "show more".
        const state = stateWithTokenCounts({ eth: 8, pol: 3 });

        expect(selectDisplayedNetworkSymbols(state, undefined, DEVICE_KEY)).toEqual([ETH, POL]);
        expect(selectDisplayedNetworkSymbols(state, ROW_LIMIT, DEVICE_KEY)).toEqual([ETH]);
        expect(
            selectDisplayedWalletAssetKeysOfNetwork(state, ETH, ROW_LIMIT, DEVICE_KEY),
        ).toHaveLength(ROW_LIMIT);
        expect(selectDisplayedWalletAssetKeysOfNetwork(state, POL, ROW_LIMIT, DEVICE_KEY)).toEqual(
            [],
        );
    });

    it('stops part way through a network when the fold runs out there', () => {
        // Ethereum holds ten rows; the fold takes eight of them and nothing else.
        const state = stateWithTokenCounts({ eth: 10, pol: 3 });

        expect(selectDisplayedWalletAssetKeysOfNetwork(state, ETH, ROW_LIMIT, DEVICE_KEY)).toEqual(
            selectDisplayedWalletAssetKeysOfNetwork(state, ETH, undefined, DEVICE_KEY).slice(
                0,
                ROW_LIMIT,
            ),
        );
        expect(selectDisplayedNetworkSymbols(state, ROW_LIMIT, DEVICE_KEY)).toEqual([ETH]);
    });

    it('hands every network its rows once the fold is past', () => {
        const state = stateWithTokenCounts({ eth: 6, pol: 6 });

        expect(
            selectDisplayedWalletAssetKeysOfNetwork(state, ETH, undefined, DEVICE_KEY),
        ).toHaveLength(6);
        expect(
            selectDisplayedWalletAssetKeysOfNetwork(state, POL, undefined, DEVICE_KEY),
        ).toHaveLength(6);
    });
});

describe('the menu over the table', () => {
    // Bitcoin is worth 50c here: a small balance.
    const stateWithMenuSettings = (hasBitcoinOnlyFirmware: boolean) =>
        createState({
            accounts: [mockAccount({ symbol: BTC, balance: '0.5' })],
            rates: mockRate(BTC, 1),
            hasBitcoinOnlyFirmware,
            areSmallBalancesShown: false,
            grouping: 'networks',
        });

    it('follows the saved settings on universal firmware', () => {
        const state = stateWithMenuSettings(false);

        expect(selectIsHomeAssetTableMenuAvailable(state)).toBe(true);
        expect(selectHomeAssetGrouping(state)).toBe('networks');
        expect(selectAreAssetTableSmallBalancesDisplayed(state)).toBe(false);
        expect(selectDisplayedWalletAssetKeys(state, undefined, DEVICE_KEY)).toEqual([]);
    });

    it('is not offered on Bitcoin-only firmware, which falls back to what it would set by default', () => {
        const state = stateWithMenuSettings(true);

        expect(selectIsHomeAssetTableMenuAvailable(state)).toBe(false);
        expect(selectHomeAssetGrouping(state)).toBe('default');
        expect(selectAreAssetTableSmallBalancesDisplayed(state)).toBe(true);
        expect(selectDisplayedWalletAssetKeys(state, undefined, DEVICE_KEY)).toEqual([
            `${ALICE}/btc/`,
        ]);
    });
});
