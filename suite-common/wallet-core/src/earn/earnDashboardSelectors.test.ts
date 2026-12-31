import { type ChainRewardsWithFiat, type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { toTokenAddress } from '@suite-common/tokens';
import { mockGetSupportedNetworks } from '@suite-common/wallet-config/mocks';
import {
    type Account,
    type CryptoBaseCurrencyPair,
    type CurrentRate,
    type CurrentRatesByKey,
    type TickerId,
    asBaseCurrencyAmount,
    asTimestamp,
} from '@suite-common/wallet-types';
import {
    MOCK_CARDANO_EVERSTAKE_POOL,
    mockAccountToken,
    mockWalletAccount,
    networkSpecificDefaultCardano,
} from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { type StaticSessionId } from '@trezor/device-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type EarnListRootState,
    selectHasUnavailableYieldBalance,
    selectYieldClaimAccountItems,
    selectYieldClaimAccounts,
    selectYieldClaimListItems,
    selectYieldClaimTokens,
    selectYieldClaimTotalFiatAmount,
    selectYieldFiatPositions,
    selectYieldListItemFiatAmount,
    selectYieldListItems,
    selectYieldListVaultIcons,
    selectYieldPromoListItems,
    selectYieldTotalFiatAmount,
} from './earnDashboardSelectors';
import { fiatRatesInitialState } from '../fiat-rates/fiatRatesReducer';
import { initialWalletSettingsState } from '../settings/walletSettingsReducer';

const DEVICE_STATIC_SESSION_ID: StaticSessionId = 'selectedWallet@deviceId:0';
const OTHER_DEVICE_STATIC_SESSION_ID: StaticSessionId = 'otherWallet@otherDeviceId:0';
const RECEIPT_TOKEN_CONTRACT = '0x' + 'a'.repeat(40);
const UNDERLYING_TOKEN_CONTRACT = '0x' + 'b'.repeat(40);
const REWARD_TOKEN_CONTRACT = '0x' + 'c'.repeat(40);

const selectedDevice = mockSuiteDevice({
    id: 'selected-device',
    connected: true,
    available: true,
    remember: true,
    state: { staticSessionId: DEVICE_STATIC_SESSION_ID },
});

const createAdaAccount = (descriptor: string, balance: string, visible = true) =>
    mockWalletAccount(
        {
            symbol: asNetworkSymbol('ada'),
            descriptor: asAccountDescriptor(descriptor),
            deviceState: DEVICE_STATIC_SESSION_ID,
            balance,
            visible,
        },
        {
            ...networkSpecificDefaultCardano,
            misc: {
                staking: {
                    ...networkSpecificDefaultCardano.misc.staking,
                    poolId: MOCK_CARDANO_EVERSTAKE_POOL,
                },
            },
        },
    );

const createBtcAccount = (descriptor: string, balance = '1') =>
    mockWalletAccount({
        symbol: asNetworkSymbol('btc'),
        descriptor: asAccountDescriptor(descriptor),
        deviceState: DEVICE_STATIC_SESSION_ID,
        balance,
    });

const createEthAccount = (descriptor: string, receiptTokenBalance?: string) =>
    mockWalletAccount({
        symbol: asNetworkSymbol('eth'),
        descriptor: asAccountDescriptor(descriptor),
        deviceState: DEVICE_STATIC_SESSION_ID,
        tokens: receiptTokenBalance
            ? [
                  mockAccountToken({
                      contract: RECEIPT_TOKEN_CONTRACT,
                      symbol: 'vUSDC',
                      decimals: 6,
                      balance: receiptTokenBalance,
                  }),
              ]
            : [],
    });

const networksState = mockNetworksState(mockGetSupportedNetworks());

const getRecomputations = (selector: unknown): number =>
    (selector as { recomputations: () => number }).recomputations();

const createState = (
    accounts: Account[],
    currentFiatRates: CurrentRatesByKey = {},
): EarnListRootState => ({
    networks: networksState,
    device: {
        devices: [selectedDevice],
        selectedDevice,
        buttonRequestsByPath: {},
    },
    wallet: {
        accounts,
        settings: initialWalletSettingsState,
        fiat: { ...fiatRatesInitialState, current: currentFiatRates },
    },
});

type RateEntry = { ticker: TickerId; fiatRateKey: CryptoBaseCurrencyPair; rate: number };

// In dollars, the dollar rate is the rate itself.
const createRate = ({ ticker, rate }: RateEntry): CurrentRate => ({
    rate,
    usdRate: rate,
    lastTickerTimestamp: asTimestamp(0),
    lastSuccessfulFetchTimestamp: asTimestamp(0),
    isLoading: false,
    error: null,
    ticker,
});

const createRates = (entries: RateEntry[]): CurrentRatesByKey =>
    entries.reduce<CurrentRatesByKey>((ratesByKey, entry) => {
        ratesByKey[entry.fiatRateKey] = createRate(entry);

        return ratesByKey;
    }, {});

const vault = {
    id: 'vault-usdc',
    status: { enter: true, exit: true },
    metadata: { name: 'Vault USDC', underMaintenance: false, deprecated: false },
    network: 'ethereum',
    token: {
        address: UNDERLYING_TOKEN_CONTRACT,
        symbol: 'USDC',
        name: 'USD Coin',
        decimals: 6,
        network: 'ethereum',
    },
    outputToken: {
        address: RECEIPT_TOKEN_CONTRACT,
        symbol: 'vUSDC',
        name: 'Vault USDC',
        decimals: 6,
        network: 'ethereum',
    },
    rewardRate: { total: 0.05 },
} as YieldDtoV2;

describe('selectYieldClaimAccounts', () => {
    it('includes all claim-contract networks without vaults and excludes hidden or other-wallet accounts', () => {
        const claimAccounts = ['eth', 'arb', 'base', 'op'].map(symbol =>
            mockWalletAccount({
                symbol: asNetworkSymbol(symbol),
                deviceState: DEVICE_STATIC_SESSION_ID,
                tokens: [],
            }),
        );
        const accounts = [
            ...claimAccounts,
            createBtcAccount('btc'),
            mockWalletAccount({
                symbol: asNetworkSymbol('pol'),
                deviceState: DEVICE_STATIC_SESSION_ID,
            }),
            mockWalletAccount({
                symbol: asNetworkSymbol('arb'),
                descriptor: asAccountDescriptor('hidden'),
                deviceState: DEVICE_STATIC_SESSION_ID,
                visible: false,
            }),
            mockWalletAccount({
                symbol: asNetworkSymbol('base'),
                deviceState: OTHER_DEVICE_STATIC_SESSION_ID,
            }),
        ];

        expect(selectYieldClaimAccounts(createState(accounts))).toEqual(claimAccounts);
    });

    it('lists only ethereum accounts with claim support and keeps the reference', () => {
        const ethAccount = createEthAccount('ethclaim');
        const accounts = [createAdaAccount('ada', '5000000'), ethAccount];
        const firstAccounts = selectYieldClaimAccounts(createState([...accounts]));
        const secondAccounts = selectYieldClaimAccounts(createState([...accounts]));

        expect(firstAccounts).toEqual([ethAccount]);
        expect(secondAccounts).toBe(firstAccounts);
    });
});

type CreateRewardParams = {
    claimable: string;
    fiatClaimable: string | null;
    tokenAddress?: string;
};

const createReward = ({
    claimable,
    fiatClaimable,
    tokenAddress = REWARD_TOKEN_CONTRACT,
}: CreateRewardParams): ChainRewardsWithFiat['rewards'][number] => ({
    root: '0xroot',
    amount: claimable,
    claimed: '0',
    pending: '0',
    token: { address: tokenAddress, chainId: 1, symbol: 'USDC', decimals: 6 },
    proofs: [],
    claimable: asBaseCurrencyAmount(new BigNumber(claimable)),
    fiat: {
        amount: null,
        claimed: null,
        pending: null,
        claimable:
            fiatClaimable === null ? null : asBaseCurrencyAmount(new BigNumber(fiatClaimable)),
    },
});

const createChainRewards = (
    account: Account,
    rewards: ChainRewardsWithFiat['rewards'],
): ChainRewardsWithFiat => ({
    chainId: 1,
    address: account.descriptor,
    totalClaimable: rewards
        .reduce((total, reward) => total.plus(reward.claimable), new BigNumber(0))
        .toFixed(),
    rewards,
});

describe('selectYieldClaimListItems', () => {
    const claimAccount = createEthAccount('ethclaimer', '1000000');
    const emptyAccount = createEthAccount('ethnoclaim');
    const createRewards = () => [
        createChainRewards(claimAccount, [
            createReward({ claimable: '1000000', fiatClaimable: '1.25' }),
            createReward({ claimable: '500000', fiatClaimable: '0.75' }),
        ]),
        createChainRewards(emptyAccount, [createReward({ claimable: '0', fiatClaimable: '0' })]),
    ];

    it.each([
        ['arb', 42161],
        ['base', 8453],
        ['op', 10],
    ] as const)(
        'keeps %s rewards claimable after all vaults and positions are gone',
        (symbol, chainId) => {
            const account = mockWalletAccount({
                symbol: asNetworkSymbol(symbol),
                deviceState: DEVICE_STATIC_SESSION_ID,
                tokens: [],
            });
            const state = createState([account]);
            const reward = createReward({ claimable: '1000000', fiatClaimable: '1' });
            const rewards: ChainRewardsWithFiat[] = [
                {
                    ...createChainRewards(account, [
                        { ...reward, token: { ...reward.token, chainId } },
                    ]),
                    chainId,
                },
            ];

            expect(selectYieldClaimAccountItems(state, rewards, [])).toEqual([
                {
                    summary: expect.objectContaining({
                        accountKey: account.key,
                        networkSymbol: asNetworkSymbol(symbol),
                        claimableRewardsCount: 1,
                    }),
                    vaults: [],
                },
            ]);
            expect(selectYieldClaimTotalFiatAmount(state, rewards)?.toString()).toBe('1');
        },
    );

    it('builds one claim item per account with claimable rewards', () => {
        const state = createState([createAdaAccount('ada', '5000000'), emptyAccount, claimAccount]);

        expect(selectYieldClaimListItems(state, createRewards())).toEqual([
            {
                accountKey: claimAccount.key,
                networkSymbol: asNetworkSymbol('eth'),
                claimableRewardsCount: 2,
                fiatClaimableAmount: expect.anything(),
                tokens: [
                    {
                        networkSymbol: asNetworkSymbol('eth'),
                        contractAddress: REWARD_TOKEN_CONTRACT,
                        symbol: 'USDC',
                        decimals: 6,
                        claimableAmount: '1.5',
                    },
                ],
            },
        ]);
        expect(
            selectYieldClaimListItems(state, createRewards())[0]?.fiatClaimableAmount?.toString(),
        ).toBe('2');
        expect(selectYieldClaimTokens(state, createRewards())).toEqual([
            {
                networkSymbol: asNetworkSymbol('eth'),
                contractAddress: REWARD_TOKEN_CONTRACT,
                symbol: 'USDC',
            },
        ]);
        expect(selectYieldClaimTotalFiatAmount(state, createRewards())?.toString()).toBe('2');
    });

    it('returns null total when any claim item lacks a fiat value', () => {
        const state = createState([claimAccount]);
        const rewards = [
            createChainRewards(claimAccount, [
                createReward({ claimable: '1000000', fiatClaimable: null }),
            ]),
        ];

        expect(selectYieldClaimListItems(state, rewards)[0]?.fiatClaimableAmount).toBeNull();
        expect(selectYieldClaimTotalFiatAmount(state, rewards)).toBeNull();
    });

    it('keeps item, token, total and account item references across recreated accounts', () => {
        const rewards = createRewards();
        const createRecreatedState = () =>
            createState([{ ...claimAccount }, { ...emptyAccount }, createAdaAccount('ada', '1')]);
        const first = selectYieldClaimListItems(createRecreatedState(), rewards);
        const second = selectYieldClaimListItems(createRecreatedState(), rewards);

        expect(second).toBe(first);
        expect(second[0]).toBe(first[0]);
        expect(second[0]?.tokens).toBe(first[0]?.tokens);
        expect(second[0]?.fiatClaimableAmount).toBe(first[0]?.fiatClaimableAmount);
        expect(selectYieldClaimTokens(createRecreatedState(), rewards)).toBe(
            selectYieldClaimTokens(createRecreatedState(), rewards),
        );
        expect(selectYieldClaimTotalFiatAmount(createRecreatedState(), rewards)).toBe(
            selectYieldClaimTotalFiatAmount(createRecreatedState(), rewards),
        );
        expect(selectYieldClaimAccountItems(createRecreatedState(), rewards, [vault])).toBe(
            selectYieldClaimAccountItems(createRecreatedState(), rewards, [vault]),
        );
    });

    it('keeps token references when the rewards data is refreshed', () => {
        const state = createState([claimAccount, emptyAccount]);
        const firstTokens = selectYieldClaimTokens(state, createRewards());
        const secondTokens = selectYieldClaimTokens(state, createRewards());

        expect(secondTokens).toBe(firstTokens);
    });

    it('returns a new reference when a claimable amount changes', () => {
        const state = createState([claimAccount]);
        const buildFor = (claimable: string) =>
            selectYieldClaimListItems(state, [
                createChainRewards(claimAccount, [
                    createReward({ claimable, fiatClaimable: '1.25' }),
                ]),
            ]);

        expect(buildFor('2000000')).not.toBe(buildFor('1000000'));
    });

    it('attaches the account vault positions to the claim account items', () => {
        const state = createState([claimAccount, emptyAccount]);
        const secondVault = { ...vault, id: 'vault-second' } as YieldDtoV2;

        expect(selectYieldClaimAccountItems(state, createRewards(), [vault, secondVault])).toEqual([
            {
                summary: expect.objectContaining({ accountKey: claimAccount.key }),
                vaults: [
                    { name: 'Vault USDC', tokenContract: UNDERLYING_TOKEN_CONTRACT },
                    { name: 'Vault USDC', tokenContract: UNDERLYING_TOKEN_CONTRACT },
                ],
            },
        ]);
        expect(selectYieldClaimAccountItems(state, createRewards(), [])).toEqual([
            { summary: expect.objectContaining({ accountKey: claimAccount.key }), vaults: [] },
        ]);
    });
});

describe('selectYieldListItems', () => {
    it('rounds midpoint rates consistently for positions and offers', () => {
        const state = createState([createEthAccount('ethposition', '1000000')]);
        const opportunities = [{ ...vault, rewardRate: { ...vault.rewardRate, total: 0.01005 } }];

        expect(selectYieldListItems(state, opportunities)[0]?.apy).toBe(1.01);
        expect(selectYieldPromoListItems(state, opportunities)[0]?.apy).toBe(1.01);
    });

    it('lists accounts holding the vault receipt token', () => {
        const positionAccount = createEthAccount('ethposition', '1000000');
        const state = createState([createEthAccount('ethempty'), positionAccount]);

        expect(selectYieldListItems(state, [vault])).toEqual([
            expect.objectContaining({
                id: `${vault.id}-${positionAccount.key}`,
                networkSymbol: asNetworkSymbol('eth'),
                tokenSymbol: 'USDC',
                vaultName: 'Vault USDC',
                apy: 5,
                underlyingTokenContract: UNDERLYING_TOKEN_CONTRACT,
                receiptTokenContract: RECEIPT_TOKEN_CONTRACT,
                contractAddress: RECEIPT_TOKEN_CONTRACT,
                tokenContractAddress: UNDERLYING_TOKEN_CONTRACT,
                accountKey: positionAccount.key,
            }),
        ]);
    });

    it('lists a receipt token position without a price per share and skips underlying-only accounts', () => {
        const positionAccount = createEthAccount('ethposition', '100000000');
        const underlyingOnlyAccount = mockWalletAccount({
            symbol: asNetworkSymbol('eth'),
            descriptor: asAccountDescriptor('ethunderlying'),
            deviceState: DEVICE_STATIC_SESSION_ID,
            tokens: [mockAccountToken({ contract: UNDERLYING_TOKEN_CONTRACT, balance: '50' })],
        });
        const state = createState([positionAccount, underlyingOnlyAccount]);

        expect(selectYieldListItems(state, [vault])).toEqual([
            expect.objectContaining({
                accountKey: positionAccount.key,
                tokenBalance: null,
            }),
        ]);
        expect(selectYieldFiatPositions(state, [vault])).toEqual([]);
        expect(selectHasUnavailableYieldBalance(state, [vault])).toBe(true);
    });

    it('keeps item and array references across recreated state', () => {
        const accounts = [createEthAccount('ethposition', '1000000')];
        const firstItems = selectYieldListItems(createState([...accounts]), [vault]);
        const secondItems = selectYieldListItems(createState([...accounts]), [vault]);

        expect(secondItems).toBe(firstItems);
        expect(secondItems[0]).toBe(firstItems[0]);
    });

    it('skips recomputation when accounts without a position change', () => {
        const yieldOpportunities = [vault];
        const positionAccount = createEthAccount('ethposition', '1000000');
        const unrelatedAccount = createEthAccount('ethunrelated');
        const otherDeviceAccount = {
            ...createEthAccount('ethotherdevice', '1000000'),
            deviceState: OTHER_DEVICE_STATIC_SESSION_ID,
        };
        const firstItems = selectYieldListItems(
            createState([positionAccount, unrelatedAccount]),
            yieldOpportunities,
        );
        const recomputations = getRecomputations(selectYieldListItems);

        const secondItems = selectYieldListItems(
            createState([
                positionAccount,
                { ...unrelatedAccount, balance: '2' },
                otherDeviceAccount,
            ]),
            yieldOpportunities,
        );

        expect(secondItems).toBe(firstItems);
        expect(getRecomputations(selectYieldListItems)).toBe(recomputations);
    });

    it('recomputes when a position account loses its position', () => {
        const yieldOpportunities = [vault];
        const firstItems = selectYieldListItems(
            createState([createEthAccount('ethposition', '1000000')]),
            yieldOpportunities,
        );
        const recomputations = getRecomputations(selectYieldListItems);

        const secondItems = selectYieldListItems(
            createState([createEthAccount('ethposition')]),
            yieldOpportunities,
        );

        expect(firstItems).toHaveLength(1);
        expect(secondItems).toEqual([]);
        expect(getRecomputations(selectYieldListItems)).toBe(recomputations + 1);
    });

    it('orders positions by network token order and account index instead of the API order', () => {
        const usdtReceiptTokenContract = '0x' + 'd'.repeat(40);
        const usdtVault = {
            ...vault,
            id: 'vault-usdt',
            token: { ...vault.token, symbol: 'USDT', name: 'Tether' },
            outputToken: {
                ...vault.outputToken,
                address: usdtReceiptTokenContract,
                symbol: 'vUSDT',
                name: 'Vault USDT',
            },
        } as YieldDtoV2;
        const secondAccount = mockWalletAccount({
            symbol: asNetworkSymbol('eth'),
            descriptor: asAccountDescriptor('ethsecond'),
            deviceState: DEVICE_STATIC_SESSION_ID,
            index: 1,
            tokens: [mockAccountToken({ contract: RECEIPT_TOKEN_CONTRACT, balance: '1000000' })],
        });
        const firstAccount = mockWalletAccount({
            symbol: asNetworkSymbol('eth'),
            descriptor: asAccountDescriptor('ethfirst'),
            deviceState: DEVICE_STATIC_SESSION_ID,
            index: 0,
            tokens: [
                mockAccountToken({ contract: usdtReceiptTokenContract, balance: '1000000' }),
                mockAccountToken({ contract: RECEIPT_TOKEN_CONTRACT, balance: '1000000' }),
            ],
        });
        const state = createState([secondAccount, firstAccount]);

        expect(
            selectYieldListItems(state, [usdtVault, vault]).map(({ id, accountKey }) => ({
                id,
                accountKey,
            })),
        ).toEqual([
            { id: `${vault.id}-${firstAccount.key}`, accountKey: firstAccount.key },
            { id: `${vault.id}-${secondAccount.key}`, accountKey: secondAccount.key },
            { id: `${usdtVault.id}-${firstAccount.key}`, accountKey: firstAccount.key },
        ]);
    });

    it('returns a new reference when a position balance changes', () => {
        const sameTokenVault = {
            ...vault,
            token: { ...vault.token, address: RECEIPT_TOKEN_CONTRACT },
        } as YieldDtoV2;
        const firstItems = selectYieldListItems(
            createState([createEthAccount('ethposition', '1000000')]),
            [sameTokenVault],
        );
        const secondItems = selectYieldListItems(
            createState([createEthAccount('ethposition', '2000000')]),
            [sameTokenVault],
        );

        expect(secondItems).not.toBe(firstItems);
    });
});

describe('selectYieldPromoListItems', () => {
    const state = createState([]);

    it('keeps positions visible when deposits are paused and omits the offer', () => {
        const paused = { ...vault, status: { enter: false, exit: true } };
        const positionState = createState([createEthAccount('ethposition', '2000000')]);

        expect(selectYieldPromoListItems(positionState, [paused])).toEqual([]);
        expect(selectYieldListItems(positionState, [paused])).toHaveLength(1);
    });

    it('maps vaults to promo items regardless of account positions', () => {
        expect(selectYieldPromoListItems(state, [vault])).toEqual([
            {
                id: vault.id,
                yieldId: vault.id,
                vaultName: 'Vault USDC',
                tokenSymbol: 'USDC',
                networkSymbol: asNetworkSymbol('eth'),
                underlyingTokenContract: UNDERLYING_TOKEN_CONTRACT,
                receiptTokenContract: RECEIPT_TOKEN_CONTRACT,
                contractAddress: UNDERLYING_TOKEN_CONTRACT,
                tokenContractAddress: UNDERLYING_TOKEN_CONTRACT,
                apy: 5,
                token: vault.token,
                outputToken: vault.outputToken,
                pricePerShareState: undefined,
            },
        ]);
    });

    it('skips vaults on unknown networks or without a token address', () => {
        const unknownNetworkVault = {
            ...vault,
            id: 'vault-unknown',
            network: 'unknown',
        } as unknown as YieldDtoV2;
        const noAddressVault = {
            ...vault,
            id: 'vault-no-address',
            token: { ...vault.token, address: undefined },
        } as unknown as YieldDtoV2;

        expect(
            selectYieldPromoListItems(state, [unknownNetworkVault, noAddressVault, vault]).map(
                ({ id }) => id,
            ),
        ).toEqual([vault.id]);
    });

    it('sets a null receipt token contract and apy when the vault has none', () => {
        const noOutputVault = {
            ...vault,
            outputToken: undefined,
            rewardRate: { total: 0 },
        } as unknown as YieldDtoV2;

        expect(selectYieldPromoListItems(state, [noOutputVault])).toEqual([
            expect.objectContaining({ vaultName: '', receiptTokenContract: null, apy: null }),
        ]);
    });

    it('orders vaults by apy descending instead of the API order', () => {
        const lowApyVault = {
            ...vault,
            id: 'vault-low',
            rewardRate: { total: 0.01 },
        } as YieldDtoV2;
        const highApyVault = {
            ...vault,
            id: 'vault-high',
            rewardRate: { total: 0.1 },
        } as YieldDtoV2;

        expect(
            selectYieldPromoListItems(state, [lowApyVault, vault, highApyVault]).map(
                ({ id }) => id,
            ),
        ).toEqual([highApyVault.id, vault.id, lowApyVault.id]);
    });

    it('keeps item and array references across recreated state', () => {
        const firstItems = selectYieldPromoListItems(createState([]), [vault]);
        const secondItems = selectYieldPromoListItems(createState([]), [vault]);

        expect(secondItems).toBe(firstItems);
        expect(secondItems[0]).toBe(firstItems[0]);
    });

    it('returns a stable empty array when there are no vaults', () => {
        expect(selectYieldPromoListItems(state, [])).toBe(selectYieldPromoListItems(state, []));
    });
});

describe('selectYieldListVaultIcons', () => {
    it('lists each vault once when several accounts hold the same receipt token', () => {
        const state = createState([
            createEthAccount('ethfirst', '1000000'),
            createEthAccount('ethsecond', '2000000'),
        ]);

        expect(selectYieldListItems(state, [vault])).toHaveLength(2);
        expect(selectYieldListVaultIcons(state, [vault])).toEqual([
            {
                networkSymbol: asNetworkSymbol('eth'),
                tokenSymbol: 'USDC',
                tokenContractAddress: UNDERLYING_TOKEN_CONTRACT,
            },
        ]);
    });

    it('keeps icon and array references across recreated state', () => {
        const accounts = [createEthAccount('ethposition', '1000000')];
        const firstIcons = selectYieldListVaultIcons(createState([...accounts]), [vault]);
        const secondIcons = selectYieldListVaultIcons(createState([...accounts]), [vault]);

        expect(secondIcons).toBe(firstIcons);
        expect(secondIcons[0]).toBe(firstIcons[0]);
    });

    it('returns a stable empty array when there are no positions', () => {
        expect(
            selectYieldListVaultIcons(createState([createEthAccount('ethempty')]), [vault]),
        ).toBe(selectYieldListVaultIcons(createState([]), [vault]));
    });
});

describe('earn fiat selectors', () => {
    const ethSymbol = asNetworkSymbol('eth');
    const usdcContract = toTokenAddress(UNDERLYING_TOKEN_CONTRACT);
    const usdcFiatRateKey = getFiatRateKey(ethSymbol, 'usd', usdcContract);
    const usdcRate = (rate: number): RateEntry => ({
        ticker: { symbol: ethSymbol, tokenAddress: usdcContract },
        fiatRateKey: usdcFiatRateKey,
        rate,
    });

    const accounts = [createEthAccount('ethposition', '2')];

    const valuedVault = {
        ...vault,
        state: {
            pricePerShareState: {
                shareToken: vault.outputToken,
                quoteToken: vault.token,
                price: '1.25',
            },
        },
    } as YieldDtoV2;

    it('marks the underlying amount of a priced vault as available', () => {
        const state = createState(accounts);

        expect(selectYieldListItems(state, [valuedVault])[0]?.tokenBalance).toBe('2.5');
        expect(selectHasUnavailableYieldBalance(state, [valuedVault])).toBe(false);
    });

    it('projects one fiat position per valued yield item', () => {
        const state = createState(accounts);

        expect(selectYieldFiatPositions(state, [valuedVault])).toEqual([
            {
                tickerId: { symbol: ethSymbol, tokenAddress: usdcContract },
                fiatRateKey: usdcFiatRateKey,
                balance: '2.5',
            },
        ]);
    });

    it('values both accounts holding shares in the same vault', () => {
        const state = createState(
            [...accounts, createEthAccount('ethsecond', '1')],
            createRates([usdcRate(2)]),
        );

        expect(selectYieldTotalFiatAmount(state, [valuedVault])).toBe('7.5');
    });

    it('values a yield item like the total when the rate key uses another contract casing', () => {
        const checksummedContract = toTokenAddress(
            `0x${UNDERLYING_TOKEN_CONTRACT.slice(2).toUpperCase()}`,
        );
        const state = createState(
            accounts,
            createRates([
                {
                    ticker: { symbol: ethSymbol, tokenAddress: checksummedContract },
                    fiatRateKey: getFiatRateKey(ethSymbol, 'usd', checksummedContract),
                    rate: 2,
                },
            ]),
        );
        const [item] = selectYieldListItems(state, [valuedVault]);

        expect(item && selectYieldListItemFiatAmount(state, item)?.toString()).toBe('5');
        expect(selectYieldTotalFiatAmount(state, [valuedVault])).toBe('5');
    });
});
