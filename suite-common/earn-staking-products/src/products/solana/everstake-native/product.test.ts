import type { EthOrSolStats } from '@suite-common/earn-staking-api';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingFeeInfo,
    mockStakingPlan,
    mockStakingRunOnDevice,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import {
    MOCK_SOLANA_EVERSTAKE_VALIDATOR,
    mockSolanaStakingAccount,
} from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type { TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import {
    mockGetTrezorBlockchain,
    mockGetTrezorConnect,
} from '@trezor/network-module-suite-common-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import type { SolanaTxMeta, TransactionShim } from '@trezor/network-solana/types';
import { ok } from '@trezor/type-utils';

import {
    type SolanaEverstakeNativeProductDeps,
    createSolanaEverstakeNativeProduct,
} from './product';
import type { SolanaRuntime } from '../../../kits/solana/types';
import { everstakeProvider } from '../../../providers/everstake';
import { externalProvider } from '../../../providers/external';
import { luganodesProvider } from '../../../providers/luganodes';

const stats: EthOrSolStats = { symbol: 'sol', apy: 6.24 };
const DESCRIPTOR = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';
const SIGNATURE = '11'.repeat(64);

const txShim: TransactionShim = {
    serialize: () => 'serialized',
    serializeMessage: () => 'message',
    addSignature: mock<TransactionShim['addSignature']>(() => undefined),
};

const stakeMeta: SolanaTxMeta = {
    deviceAmountLamports: '1002282880',
    feeLamports: '42500',
    rentLamports: '2282880',
    feeIncludingRentLamports: '2325380',
    hasSplitInstruction: false,
    lastValidBlockHeight: 1_000_000,
};

const staleBuild = {
    success: false,
    errorCode: 'INSUFFICIENT_ACTIVE_STAKE',
    errorMessage: 'not built here',
} as const;

// The runtime is reduced to what the operations call; the stake builder answers the composed
// transaction, the unstake and claim builders only show which stake accounts they may take.
const mockRuntime = {
    selectSolanaConnection: () => ({ kind: 'connection' }),
    address: (value: string) => value,
    simulateSerializedTransaction: () => Promise.resolve(null),
    prepareStakeSolTx: mock<SolanaRuntime['prepareStakeSolTx']>(() =>
        Promise.resolve({ success: true, txShim, solanaTxMeta: stakeMeta }),
    ),
    prepareUnstakeSolTx: mock<SolanaRuntime['prepareUnstakeSolTx']>(() =>
        Promise.resolve(staleBuild),
    ),
    prepareClaimSolTx: mock<SolanaRuntime['prepareClaimSolTx']>(() => Promise.resolve(staleBuild)),
};

jest.mock('@trezor/network-solana/runtime', () => ({
    __esModule: true,
    default: () => Promise.resolve(mockRuntime),
}));

const createDeps = () =>
    createMockDeps<SolanaEverstakeNativeProductDeps>({
        getStakingStats: () => Promise.resolve(stats),
        getTrezorConnect: mockGetTrezorConnect,
        getTrezorBlockchain: mockGetTrezorBlockchain,
    });

// A device and a backend answering every call of a stake, so the product runs end to end.
const createScriptedDeps = () => {
    const blockchain = {
        getInfo: mock<TrezorBlockchainApi['getInfo']>(() =>
            Promise.resolve(
                ok({
                    url: 'https://sol1.trezor.io/',
                    name: 'Solana',
                    shortcut: 'sol',
                    testnet: false,
                    version: '1',
                    decimals: 9,
                    blockHeight: 1_000_000,
                    blockHash: 'hash',
                    network: 'mainnet-beta',
                }),
            ),
        ),
        estimateFee: mock<TrezorBlockchainApi['estimateFee']>(() =>
            Promise.resolve(
                ok({
                    blockTime: -1,
                    minFee: 5000,
                    maxFee: 1,
                    minPriorityFee: 0,
                    levels: [{ feePerUnit: '150000', feeLimit: '250000', feePerTx: '42500' }],
                }),
            ),
        ),
        pushTransaction: mock<TrezorBlockchainApi['pushTransaction']>(() =>
            Promise.resolve(ok({ txid: 'solanaTxid' })),
        ),
    };
    const connect = {
        solanaSignTransaction: mock<TrezorConnectCoreMethods['solanaSignTransaction']>(() =>
            Promise.resolve(ok({ signature: SIGNATURE })),
        ),
    };

    return {
        ...createMockDeps<SolanaEverstakeNativeProductDeps>({
            getStakingStats: () => Promise.resolve(stats),
            getTrezorConnect: () => connect,
            getTrezorBlockchain: () => blockchain,
        }),
        blockchain,
        connect,
    };
};

const createEverstakeProduct = (symbol = 'sol', deps = createDeps()) =>
    createSolanaEverstakeNativeProduct({
        networkSymbol: asNetworkSymbol(symbol),
        provider: everstakeProvider,
        messageSystemFeatures: {},
        sdkSource: '111',
        ...deps,
    });

describe('createSolanaEverstakeNativeProduct', () => {
    it.each(['sol', 'dsol'])('builds the Everstake product for %s', symbol => {
        expect(createEverstakeProduct(symbol).descriptor.id).toBe(
            `${symbol}:${symbol}:everstake:native`,
        );
    });

    it.each([
        { name: 'a provider without a Solana vote account', provider: luganodesProvider },
        { name: 'a provider that is not active', provider: externalProvider },
    ])('refuses $name', ({ provider }) => {
        expect(() =>
            createSolanaEverstakeNativeProduct({
                networkSymbol: asNetworkSymbol('sol'),
                provider,
                messageSystemFeatures: {},
                sdkSource: '111',
                ...createDeps(),
            }),
        ).toThrow(`${provider.id} has no sol vote account`);
    });

    it('fetches the product info through the injected client', async () => {
        const deps = createDeps();

        await expect(
            createEverstakeProduct('sol', deps).fetchProductInfo({}),
        ).resolves.toMatchObject({ rate: 6.24, entryPeriodDays: 1, exitPeriodDays: 1 });
        expect(deps.getStakingStats).toHaveBeenCalledTimes(1);
    });

    it('fetches the devnet product info with the epoch periods and no rate', async () => {
        await expect(createEverstakeProduct('dsol').fetchProductInfo({})).resolves.toMatchObject({
            rate: null,
            entryPeriodDays: 1,
            exitPeriodDays: 1,
        });
    });

    it('derives the position of the stake delegated to the provider', () => {
        const product = createEverstakeProduct();

        expect(
            product.getPosition({
                account: mockSolanaStakingAccount('everstakeAndExternal'),
                productInfo: null,
                transactions: [],
            }),
        ).toMatchObject({
            productId: 'sol:sol:everstake:native',
            status: 'active',
            balances: { staked: '5000000000' },
        });
        expect(
            product.getPosition({
                account: mockSolanaStakingAccount('externalOnly'),
                productInfo: null,
                transactions: [],
            }),
        ).toBeNull();
    });

    it('owns only the vote account of its own network', () => {
        const devnetVoteAccount = everstakeProvider.identities[asNetworkSymbol('dsol')]?.[0];
        const devnetAccount = mockStakingAccount({
            symbol: asNetworkSymbol('dsol'),
            misc: {
                solStakingAccounts: [
                    {
                        status: 'active',
                        stake: '2000000000',
                        rentExemptReserve: '2282880',
                        voterPubkey: devnetVoteAccount,
                    },
                    {
                        status: 'active',
                        stake: '3000000000',
                        rentExemptReserve: '2282880',
                        voterPubkey: MOCK_SOLANA_EVERSTAKE_VALIDATOR,
                    },
                ],
            },
        });

        expect(
            createEverstakeProduct('dsol').getPosition({
                account: devnetAccount,
                productInfo: null,
                transactions: [],
            })?.balances.staked,
        ).toBe('2000000000');
    });

    it.each(['sol', 'dsol'])('bounds a %s stake by the limits of its own network', symbol => {
        expect(
            createEverstakeProduct(symbol).getAmountBounds({
                account: mockStakingAccount({
                    symbol: asNetworkSymbol(symbol),
                    balance: '1000000000',
                }),
                position: null,
                operation: 'stake',
                options: {},
            }),
        ).toEqual({ min: '1000000000', max: '995000000' });
    });

    it.each([
        { kind: 'unstake', builder: 'prepareUnstakeSolTx' },
        { kind: 'withdraw', builder: 'prepareClaimSolTx' },
    ] as const)(
        'builds the $kind from the vote accounts it reads the position by',
        async ({ kind, builder }) => {
            const product = createEverstakeProduct('sol', createScriptedDeps());
            const payload = { kind, amount: stakingAmountSchema.parse('1000000000') };

            await product.composeStep({
                account: mockSolanaStakingAccount('active', {
                    descriptor: asAccountDescriptor(DESCRIPTOR),
                }),
                plan: mockStakingPlan({ operation: kind }),
                step: mockStakingStep({ id: kind, kind, payload }),
                transactions: [],
                productInfo: null,
                customFee: null,
                feeInfo: mockStakingFeeInfo(),
                stepOptions: {},
            });

            expect(mockRuntime[builder]).toHaveBeenLastCalledWith(
                expect.objectContaining({
                    voteAccounts: everstakeProvider.identities[asNetworkSymbol('sol')],
                }),
            );
        },
    );

    it('plans, composes, signs and broadcasts a stake through the Solana kit', async () => {
        const deps = createScriptedDeps();
        const product = createEverstakeProduct('sol', deps);
        const account = mockSolanaStakingAccount('active', {
            descriptor: asAccountDescriptor(DESCRIPTOR),
        });
        const amount = stakingAmountSchema.parse('1000000000');

        const plan = await product.planOperation({
            account,
            position: null,
            productInfo: null,
            operation: 'stake',
            amount,
            options: {},
        });
        const [step] = plan.steps;

        if (step === undefined) {
            throw new Error('The stake plan has no step.');
        }

        const stepParams = { account, plan, step, transactions: [], productInfo: null };
        const composedStep = await product.composeStep({
            ...stepParams,
            customFee: null,
            feeInfo: mockStakingFeeInfo(),
            stepOptions: {},
        });
        const signedStep = await product.signStep({
            ...stepParams,
            composedStep,
            feeLevel: 'normal',
            reportDetails: () => {},
            getAccount: () => stepParams.account,
            getTransactions: () => [],
            runOnDevice: mockStakingRunOnDevice({ chunkify: true }),
        });
        const broadcast = await product.broadcastStep({
            ...stepParams,
            composedStep,
            feeLevel: 'normal',
            signedStep,
            isMevProtectionEnabled: true,
        });

        expect(plan.targets).toEqual([
            { address: MOCK_SOLANA_EVERSTAKE_VALIDATOR, providerId: 'everstake' },
        ]);
        expect(mockRuntime.prepareStakeSolTx).toHaveBeenCalledWith(
            expect.objectContaining({
                from: DESCRIPTOR,
                amount: '1',
                validator: MOCK_SOLANA_EVERSTAKE_VALIDATOR,
                source: '111',
            }),
        );
        expect(deps.blockchain.estimateFee).toHaveBeenCalledWith({
            coin: 'sol',
            request: { specific: { data: 'serialized', newAccountProgramName: 'staking' } },
        });
        expect(deps.connect.solanaSignTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                path: account.path,
                serializedTx: 'message',
                chunkify: true,
            }),
        );
        expect(signedStep).toEqual({
            serializedTx: 'serialized',
            details: null,
            signedPayload: { lastValidBlockHeight: 1_000_000 },
        });
        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith({
            tx: 'serialized',
            coin: 'sol',
            disableAlternativeRPC: false,
        });
        expect(broadcast).toMatchObject({
            txid: 'solanaTxid',
            pendingTransaction: {
                solanaSpecific: { stakeOperation: { type: 'stake', amount: '1002282880' } },
                deadline: 1_000_150,
            },
        });
    });
});
