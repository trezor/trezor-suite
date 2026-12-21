import {
    type StakingPosition,
    type StakingPositionTarget,
    type StakingProductInfo,
    type StakingTransaction,
    stakingAmountSchema,
    stakingPositionSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingProductInfo,
    mockStakingTransaction,
} from '@suite-common/earn-staking-common/mocks';
import {
    type EthereumStakingScenario,
    mockEthereumStakingAccount,
} from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getEverstakePoolDeployment } from './deployments';
import { createEthereumEverstakePooledProductDescriptor } from './descriptor';
import { getEthereumEverstakePooledProductPosition } from './position';
import { everstakeProvider } from '../../../providers/everstake';

const ETHER = '000000000000000000';

type EthereumParsedData = NonNullable<StakingTransaction['ethereumSpecific']>['parsedData'];

const ETH_POOL_ADDRESS = '0xD523794C879D9eC028960a231F866758e405bE34';
const THOD_POOL_ADDRESS = '0x7967AcFc9EB46cA2d20076B61B05e224F2d0B8b3';
const ETH_TREASURY_ADDRESS = '0x19449f0f696703Aa3b1485DfA2d855F33659397a';
const THOD_TREASURY_ADDRESS = '0xCDd543223b6ef6CE26E7f80F7837c5C1A88aF683';
const ETH_ACCOUNTING_ADDRESS = '0x7a7f0b3c23C23a31cFcb0c44709be70d4D545c6e';
const THOD_ACCOUNTING_ADDRESS = '0x6Cf2F03804b171ef9CAFC71e302CA0e08A3FDC28';

// The account's call to the contract the method belongs to, as the backend reports it.
const everstakeCallDetails = (methodId: string): StakingTransaction['details'] => ({
    vin: [],
    vout: [
        {
            n: 0,
            isAddress: true,
            addresses: [
                methodId.toLowerCase() === '0x33986ffa' ? ETH_ACCOUNTING_ADDRESS : ETH_POOL_ADDRESS,
            ],
        },
    ],
    size: 0,
    totalInput: '0',
    totalOutput: '0',
});

const createDescriptor = (symbol: string) => {
    const networkSymbol = asNetworkSymbol(symbol);

    return createEthereumEverstakePooledProductDescriptor({
        networkSymbol,
        deployment: getEverstakePoolDeployment(networkSymbol),
    });
};

const eth = createDescriptor('eth');
const thod = createDescriptor('thod');

const amount = (value: string) => stakingAmountSchema.parse(value);

const everstakeTarget = (staked: string): StakingPositionTarget => ({
    address: ETH_POOL_ADDRESS,
    providerId: everstakeProvider.id,
    name: 'Everstake',
    amount: amount(staked),
});

const emptyPosition: StakingPosition = {
    productId: eth.id,
    status: 'inactive',
    lockup: 'locked',
    balances: {
        staked: amount('0'),
        pending: amount('0'),
        unstaking: amount('0'),
        withdrawable: amount('0'),
        rewards: amount('0'),
    },
    activations: [],
    unlocks: [],
    targets: [],
    operations: ['stake'],
    pendingTransactions: [],
    warnings: [],
    details: { kind: 'everstake-pooled', instantFills: [] },
    revalidateAt: null,
};

const stakingTransaction = (methodId: string, blockHeight: number | undefined) =>
    mockStakingTransaction({
        txid: `${methodId}-${blockHeight ?? 'pending'}`,
        blockHeight,
        ethereumSpecific: {
            status: blockHeight === undefined ? -1 : 1,
            nonce: 6,
            gasLimit: 300_000,
            parsedData: { methodId, name: 'staking' },
        },
        details: everstakeCallDetails(methodId),
    });

const readPosition = (scenario: EthereumStakingScenario) =>
    getEthereumEverstakePooledProductPosition({
        productId: eth.id,
        poolAddress: ETH_POOL_ADDRESS,
        withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
        accountingAddress: ETH_ACCOUNTING_ADDRESS,
        account: mockEthereumStakingAccount(scenario),
        productInfo: null,
        transactions: [],
    });

describe('getEthereumEverstakePooledProductPosition', () => {
    it.each<{ scenario: EthereumStakingScenario; expected: StakingPosition | null }>([
        { scenario: 'none', expected: null },
        { scenario: 'otherPool', expected: null },
        {
            scenario: 'pending',
            expected: {
                ...emptyPosition,
                status: 'activating',
                balances: { ...emptyPosition.balances, pending: amount(`75${ETHER.slice(2)}`) },
                activations: [
                    { amount: amount(`75${ETHER.slice(2)}`), startedAt: null, availableAt: null },
                ],
            },
        },
        {
            scenario: 'pendingDeposited',
            expected: {
                ...emptyPosition,
                status: 'activating',
                balances: { ...emptyPosition.balances, pending: amount(`25${ETHER.slice(2)}`) },
                activations: [
                    { amount: amount(`25${ETHER.slice(2)}`), startedAt: null, availableAt: null },
                ],
            },
        },
        {
            scenario: 'active',
            expected: {
                ...emptyPosition,
                status: 'active',
                balances: {
                    ...emptyPosition.balances,
                    staked: amount(`205${ETHER.slice(2)}`),
                    rewards: amount(`5${ETHER.slice(2)}`),
                },
                targets: [everstakeTarget(`205${ETHER.slice(2)}`)],
                operations: ['stake', 'unstake'],
            },
        },
        {
            scenario: 'unstaking',
            expected: {
                ...emptyPosition,
                status: 'active',
                balances: {
                    ...emptyPosition.balances,
                    staked: amount(`102${ETHER.slice(2)}`),
                    unstaking: amount(`5${ETHER.slice(1)}`),
                    rewards: amount(`2${ETHER.slice(2)}`),
                },
                unlocks: [{ amount: amount(`5${ETHER.slice(1)}`), availableAt: null }],
                targets: [everstakeTarget(`102${ETHER.slice(2)}`)],
                operations: ['stake', 'unstake'],
            },
        },
        {
            scenario: 'claimable',
            expected: {
                ...emptyPosition,
                status: 'active',
                balances: {
                    ...emptyPosition.balances,
                    staked: amount(`102${ETHER.slice(2)}`),
                    withdrawable: amount(`5${ETHER.slice(1)}`),
                    rewards: amount(`2${ETHER.slice(2)}`),
                },
                targets: [everstakeTarget(`102${ETHER.slice(2)}`)],
                operations: ['stake', 'unstake', 'withdraw'],
            },
        },
        {
            scenario: 'partiallyClaimable',
            expected: {
                ...emptyPosition,
                status: 'deactivating',
                balances: {
                    ...emptyPosition.balances,
                    unstaking: amount(`5${ETHER.slice(1)}`),
                },
                unlocks: [{ amount: amount(`5${ETHER.slice(1)}`), availableAt: null }],
            },
        },
    ])('derives the $scenario position', ({ scenario, expected }) => {
        const position = readPosition(scenario);

        expect(position).toEqual(expected);

        if (position !== null) {
            expect(stakingPositionSchema.safeParse(position).success).toBe(true);
        }
    });

    it('derives the Hoodi position under the Hoodi product', () => {
        const position = getEthereumEverstakePooledProductPosition({
            productId: thod.id,
            poolAddress: THOD_POOL_ADDRESS,
            withdrawTreasuryAddress: THOD_TREASURY_ADDRESS,
            accountingAddress: THOD_ACCOUNTING_ADDRESS,
            account: mockEthereumStakingAccount('active', { symbol: asNetworkSymbol('thod') }),
            productInfo: null,
            transactions: [],
        });

        expect(position).toMatchObject({
            productId: thod.id,
            status: 'active',
            targets: [{ address: THOD_POOL_ADDRESS }],
        });
    });

    it('derives an activating position for a first stake that is still pending', () => {
        const position = getEthereumEverstakePooledProductPosition({
            productId: eth.id,
            poolAddress: ETH_POOL_ADDRESS,
            withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
            accountingAddress: ETH_ACCOUNTING_ADDRESS,
            account: mockEthereumStakingAccount('none'),
            productInfo: null,
            transactions: [stakingTransaction('0x3a29dbae', undefined)],
        });

        expect(position).toEqual({
            ...emptyPosition,
            status: 'activating',
            pendingTransactions: [{ txid: '0x3a29dbae-pending', operation: 'stake' }],
        });
        expect(stakingPositionSchema.safeParse(position).success).toBe(true);
    });

    it.each(['1.5', '0x10', '-5', '', 'abc'])(
        'has no position when the pool reports the amount %p',
        claimableAmount => {
            const account = mockEthereumStakingAccount('claimable');
            const [pool] = account.misc.stakingPools ?? [];

            expect(pool).toBeDefined();
            expect(
                getEthereumEverstakePooledProductPosition({
                    productId: eth.id,
                    poolAddress: ETH_POOL_ADDRESS,
                    withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
                    accountingAddress: ETH_ACCOUNTING_ADDRESS,
                    account: {
                        ...account,
                        misc: { ...account.misc, stakingPools: [{ ...pool!, claimableAmount }] },
                    },
                    productInfo: null,
                    transactions: [],
                }),
            ).toBeNull();
        },
    );

    it('has no position without a pool once the first stake is mined', () => {
        expect(
            getEthereumEverstakePooledProductPosition({
                productId: eth.id,
                poolAddress: ETH_POOL_ADDRESS,
                withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
                accountingAddress: ETH_ACCOUNTING_ADDRESS,
                account: mockEthereumStakingAccount('none'),
                productInfo: null,
                transactions: [
                    stakingTransaction('0x3a29dbae', 21_000_000),
                    stakingTransaction('0xa9059cbb', undefined),
                ],
            }),
        ).toBeNull();
    });

    it('lists the stake, unstake and withdraw transactions, the pending ones apart', () => {
        const position = getEthereumEverstakePooledProductPosition({
            productId: eth.id,
            poolAddress: ETH_POOL_ADDRESS,
            withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
            accountingAddress: ETH_ACCOUNTING_ADDRESS,
            account: mockEthereumStakingAccount('active'),
            productInfo: null,
            transactions: [
                stakingTransaction('0x3a29dbae', undefined),
                stakingTransaction('0x76EC871C', 0),
                stakingTransaction('0x33986ffa', undefined),
                stakingTransaction('0x3a29dbae', 21_000_000),
                stakingTransaction('0xa9059cbb', undefined),
                mockStakingTransaction({ txid: 'plain-pending', blockHeight: undefined }),
            ],
        });
        expect(position?.pendingTransactions).toEqual([
            { txid: '0x3a29dbae-pending', operation: 'stake' },
            { txid: '0x76EC871C-0', operation: 'unstake' },
            { txid: '0x33986ffa-pending', operation: 'withdraw' },
        ]);
    });

    it.each([
        { name: 'without a method id', parsedData: { name: 'x' } },
        { name: 'with a null method id', parsedData: { methodId: null, name: 'x' } },
    ])('ignores a pending transaction $name', ({ parsedData }) => {
        const transaction = mockStakingTransaction({
            txid: 'malformed-pending',
            blockHeight: undefined,
            ethereumSpecific: {
                status: -1,
                nonce: 6,
                gasLimit: 300_000,
                parsedData: parsedData as unknown as EthereumParsedData,
            },
        });

        expect(
            getEthereumEverstakePooledProductPosition({
                productId: eth.id,
                poolAddress: ETH_POOL_ADDRESS,
                withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
                accountingAddress: ETH_ACCOUNTING_ADDRESS,
                account: mockEthereumStakingAccount('active'),
                productInfo: null,
                transactions: [transaction],
            }),
        ).toMatchObject({ pendingTransactions: [], operations: ['stake', 'unstake'] });
    });

    it('has no position without a pool when only an unstake or withdraw is pending', () => {
        expect(
            getEthereumEverstakePooledProductPosition({
                productId: eth.id,
                poolAddress: ETH_POOL_ADDRESS,
                withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
                accountingAddress: ETH_ACCOUNTING_ADDRESS,
                account: mockEthereumStakingAccount('none'),
                productInfo: null,
                transactions: [
                    stakingTransaction('0x76ec871c', undefined),
                    stakingTransaction('0x33986ffa', undefined),
                ],
            }),
        ).toBeNull();
    });

    it.each(['0x3a29dbae', '0x76ec871c', '0x33986ffa'])(
        'withholds unstake while the Everstake transaction %s is pending',
        methodId => {
            const position = getEthereumEverstakePooledProductPosition({
                productId: eth.id,
                poolAddress: ETH_POOL_ADDRESS,
                withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
                accountingAddress: ETH_ACCOUNTING_ADDRESS,
                account: mockEthereumStakingAccount('active'),
                productInfo: null,
                transactions: [stakingTransaction(methodId, undefined)],
            });

            expect(position?.operations).toEqual(['stake']);
        },
    );

    it('withholds withdraw only while a withdraw is pending', () => {
        const readOperations = (methodId: string) =>
            getEthereumEverstakePooledProductPosition({
                productId: eth.id,
                poolAddress: ETH_POOL_ADDRESS,
                withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
                accountingAddress: ETH_ACCOUNTING_ADDRESS,
                account: mockEthereumStakingAccount('claimable'),
                productInfo: null,
                transactions: [stakingTransaction(methodId, undefined)],
            })?.operations;

        expect(readOperations('0x33986ffa')).toEqual(['stake']);
        expect(readOperations('0x3a29dbae')).toEqual(['stake', 'withdraw']);
    });

    describe('instant fills', () => {
        const ACCOUNT_ADDRESS = mockEthereumStakingAccount('active').descriptor;

        type Transfer = { from: string; to: string; amount?: string };

        const sentTransaction = (
            txid: string,
            transfers: Transfer[],
            type: StakingTransaction['type'] = 'sent',
        ) =>
            mockStakingTransaction({
                txid,
                type,
                internalTransfers: transfers.map(({ from, to, amount: value = '1' }) => ({
                    type: 'external',
                    from,
                    to,
                    amount: value,
                })),
            });

        const readFills = (transactions: StakingTransaction[]) =>
            getEthereumEverstakePooledProductPosition({
                productId: eth.id,
                poolAddress: ETH_POOL_ADDRESS,
                withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
                accountingAddress: ETH_ACCOUNTING_ADDRESS,
                account: mockEthereumStakingAccount('active'),
                productInfo: null,
                transactions,
            })?.details;

        it('reads an instant stake from the pool paying its treasury', () => {
            expect(
                readFills([
                    sentTransaction('0xstake', [
                        { from: ACCOUNT_ADDRESS, to: ETH_TREASURY_ADDRESS, amount: '3' },
                        { from: ETH_POOL_ADDRESS, to: ETH_TREASURY_ADDRESS, amount: '2' },
                    ]),
                ]),
            ).toEqual({
                kind: 'everstake-pooled',
                instantFills: [{ txid: '0xstake', operation: 'stake', amount: '2' }],
            });
        });

        it('reads an instant unstake from the pool paying the account', () => {
            expect(
                readFills([
                    sentTransaction('0xunstake', [
                        { from: ETH_POOL_ADDRESS, to: ACCOUNT_ADDRESS, amount: '5' },
                    ]),
                ]),
            ).toMatchObject({
                instantFills: [{ txid: '0xunstake', operation: 'unstake', amount: '5' }],
            });
        });

        it('reads a fill whatever the case of the addresses', () => {
            expect(
                readFills([
                    sentTransaction('0xstake', [
                        {
                            from: ETH_POOL_ADDRESS.toLowerCase(),
                            to: ETH_TREASURY_ADDRESS.toLowerCase(),
                            amount: '2',
                        },
                    ]),
                    sentTransaction('0xunstake', [
                        {
                            from: ETH_POOL_ADDRESS.toLowerCase(),
                            to: ACCOUNT_ADDRESS.toLowerCase(),
                            amount: '5',
                        },
                    ]),
                ]),
            ).toMatchObject({
                instantFills: [
                    { txid: '0xstake', operation: 'stake', amount: '2' },
                    { txid: '0xunstake', operation: 'unstake', amount: '5' },
                ],
            });
        });

        it('reads no fill from a claim, a transfer elsewhere or a received transaction', () => {
            expect(
                readFills([
                    sentTransaction('0xclaim', [
                        { from: ETH_TREASURY_ADDRESS, to: ACCOUNT_ADDRESS },
                    ]),
                    sentTransaction('0xother', [{ from: ETH_POOL_ADDRESS, to: '0xsomeone' }]),
                    sentTransaction(
                        '0xreceived',
                        [{ from: ETH_POOL_ADDRESS, to: ACCOUNT_ADDRESS }],
                        'recv',
                    ),
                    sentTransaction('0xplain', []),
                ]),
            ).toMatchObject({ instantFills: [] });
        });
    });

    describe('activation and unlock times', () => {
        const DAY_MS = 24 * 60 * 60 * 1000;
        const productInfo = mockStakingProductInfo({ entryPeriodDays: 4, exitPeriodDays: 3 });

        const minedTransaction = (methodId: string, blockTime: number) =>
            mockStakingTransaction({
                txid: `${methodId}-${blockTime}`,
                blockHeight: 21_000_000,
                blockTime,
                ethereumSpecific: {
                    status: 1,
                    nonce: 5,
                    gasLimit: 300_000,
                    parsedData: { methodId, name: 'staking' },
                },
                details: everstakeCallDetails(methodId),
            });

        const readTimes = (
            scenario: EthereumStakingScenario,
            transactions: StakingTransaction[],
            info: StakingProductInfo | null = productInfo,
        ) => {
            const position = getEthereumEverstakePooledProductPosition({
                productId: eth.id,
                poolAddress: ETH_POOL_ADDRESS,
                withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
                accountingAddress: ETH_ACCOUNTING_ADDRESS,
                account: mockEthereumStakingAccount(scenario),
                productInfo: info,
                transactions,
            });

            return {
                activatesAt: position?.activations.map(({ availableAt }) => availableAt),
                unlocksAt: position?.unlocks.map(({ availableAt }) => availableAt),
            };
        };

        it('dates the activation from the latest mined stake and the entry period', () => {
            expect(
                readTimes('pending', [
                    minedTransaction('0x3a29dbae', 1_700_000_000),
                    minedTransaction('0x3a29dbae', 1_700_100_000),
                    minedTransaction('0x3a29dbae', 1_700_050_000),
                ]),
            ).toEqual({ activatesAt: [1_700_100_000 * 1000 + 4 * DAY_MS], unlocksAt: [] });
        });

        const readStartedAt = (scenario: EthereumStakingScenario) =>
            getEthereumEverstakePooledProductPosition({
                productId: eth.id,
                poolAddress: ETH_POOL_ADDRESS,
                withdrawTreasuryAddress: ETH_TREASURY_ADDRESS,
                accountingAddress: ETH_ACCOUNTING_ADDRESS,
                account: mockEthereumStakingAccount(scenario),
                productInfo,
                transactions: [
                    minedTransaction('0x3a29dbae', 1_700_000_000),
                    minedTransaction('0x3a29dbae', 1_700_100_000),
                ],
            })?.activations.map(({ startedAt }) => startedAt);

        it('starts the queue wait at the latest mined stake once the pool has deposited it', () => {
            expect(readStartedAt('pendingDeposited')).toEqual([1_700_100_000 * 1000]);
        });

        it('leaves the queue wait unstarted while the pool still collects the stake', () => {
            expect(readStartedAt('pending')).toEqual([null]);
        });

        it('dates the unlock from the latest mined unstake and the exit period', () => {
            expect(
                readTimes('unstaking', [
                    minedTransaction('0x76ec871c', 1_700_000_000),
                    minedTransaction('0x3a29dbae', 1_700_200_000),
                ]),
            ).toEqual({ activatesAt: [], unlocksAt: [1_700_000_000 * 1000 + 3 * DAY_MS] });
        });

        it('leaves the times unknown without a mined transaction of the operation', () => {
            expect(readTimes('pending', [minedTransaction('0x76ec871c', 1_700_000_000)])).toEqual({
                activatesAt: [null],
                unlocksAt: [],
            });
            expect(readTimes('unstaking', [stakingTransaction('0x76ec871c', undefined)])).toEqual({
                activatesAt: [],
                unlocksAt: [null],
            });
        });

        it('leaves the times unknown without the period', () => {
            const unknownPeriods = mockStakingProductInfo({
                entryPeriodDays: null,
                exitPeriodDays: null,
            });

            expect(
                readTimes(
                    'pending',
                    [minedTransaction('0x3a29dbae', 1_700_000_000)],
                    unknownPeriods,
                ),
            ).toEqual({ activatesAt: [null], unlocksAt: [] });
            expect(
                readTimes('pending', [minedTransaction('0x3a29dbae', 1_700_000_000)], null),
            ).toEqual({ activatesAt: [null], unlocksAt: [] });
        });

        it('ignores a mined transaction without a block time', () => {
            expect(
                readTimes('pending', [
                    { ...minedTransaction('0x3a29dbae', 1_700_000_000), blockTime: undefined },
                ]),
            ).toEqual({ activatesAt: [null], unlocksAt: [] });
        });
    });
});
