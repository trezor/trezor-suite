import {
    type EthOrSolStats,
    defaultEarnStakingWorkerBaseUrl,
    earnStakingWorkerBaseUrl,
} from '@suite-common/earn-staking-api';
import {
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
    stakingProductDescriptorSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingErrorReporter } from '@suite-common/earn-staking-common/mocks';
import { createQueryClient } from '@suite-common/react-query';
import {
    type CardanoStakingScenario,
    mockCardanoStakingAccount,
    mockSolanaStakingAccount,
} from '@suite-common/wallet-types/mocks';
import { createMockDeps, mockNotExpected } from '@trezor/dependency-injection';
import {
    mockGetTrezorBlockchain,
    mockGetTrezorConnect,
} from '@trezor/network-module-suite-common-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type StakingProductsCompositionRootDeps,
    createStakingProductsCompositionRoot,
} from './createStakingProductsCompositionRoot';
import { SOLANA_EVERSTAKE_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES } from './products/solana/everstake-native/messageSystemFeatures';
import {
    type SolanaEverstakeNativeProductDeps,
    createSolanaEverstakeNativeProduct,
} from './products/solana/everstake-native/product';
import { createSolanaExternalNativeProduct } from './products/solana/external-native/product';
import { everstakeProvider } from './providers/everstake';

const createAdapters = (queryClient = createQueryClient({ shouldRefetchOnEvents: false })) => {
    const deps: StakingProductsCompositionRootDeps = {
        queryClient,
        getTrezorConnect: mockGetTrezorConnect,
        getTrezorBlockchain: mockGetTrezorBlockchain,
        getBlockchainUrl:
            mockNotExpected<StakingProductsCompositionRootDeps['getBlockchainUrl']>(
                'getBlockchainUrl',
            ),
        platform: 'desktop',
        errorReporter: mockStakingErrorReporter(),
    };

    return createStakingProductsCompositionRoot(deps);
};

describe('createStakingProductsCompositionRoot', () => {
    const adapters = createAdapters();

    it('registers the Ethereum, Solana, Cardano and Tron products for mainnet testnet networks', () => {
        expect(adapters.map(adapter => adapter.descriptor.id)).toEqual([
            'eth:eth:everstake:pooled',
            'thod:thod:everstake:pooled',
            'sol:sol:everstake:native',
            'sol:sol:external:native',
            'dsol:dsol:everstake:native',
            'dsol:dsol:external:native',
            'ada:ada:everstake:native',
            'ada:ada:fivebinaries:native',
            'ada:ada:external:native',
            'trx:trx:curated:native',
        ]);
    });

    it('gives each product the network type of its kit', () => {
        expect(
            Object.fromEntries(
                adapters.map(({ descriptor }) => [descriptor.id, descriptor.networkType]),
            ),
        ).toEqual({
            'eth:eth:everstake:pooled': 'ethereum',
            'thod:thod:everstake:pooled': 'ethereum',
            'sol:sol:everstake:native': 'solana',
            'sol:sol:external:native': 'solana',
            'dsol:dsol:everstake:native': 'solana',
            'dsol:dsol:external:native': 'solana',
            'ada:ada:everstake:native': 'cardano',
            'ada:ada:fivebinaries:native': 'cardano',
            'ada:ada:external:native': 'cardano',
            'trx:trx:curated:native': 'tron',
        });
    });

    it('gives each Everstake pool the minimum stake of its own deployment', () => {
        expect(
            adapters
                .filter(({ descriptor }) => descriptor.type === 'pooled')
                .map(({ descriptor }) => [descriptor.id, descriptor.limits.minStakeAmount]),
        ).toEqual([
            ['eth:eth:everstake:pooled', '10000000000000000'],
            ['thod:thod:everstake:pooled', '100000000000000000'],
        ]);
    });

    it('registers descriptors that match the contract', () => {
        adapters.forEach(adapter => {
            expect(stakingProductDescriptorSchema.safeParse(adapter.descriptor).success).toBe(true);
        });
    });
});

describe('product info requests', () => {
    const ENDPOINT_RESPONSES: Record<string, unknown> = {
        '/eth/stats': { symbol: 'eth', apy: 3.08, nextRewardPayout: 0 },
        '/eth/validators-queue': { activationTime: 86_400 },
        '/sol/stats': { symbol: 'sol', apy: 6.24 },
        '/ada/pools?limit=1000': { pools: [{ id: 'pool1', apy: 2.5, saturation: 40 }] },
        '/trx/stats': [
            { address: 'TAddress', name: 'LugaNodes', url: 'https://luganodes.com', apr: 4 },
        ],
    };

    const getPath = (input: RequestInfo | URL) =>
        new Request(input).url.replace(defaultEarnStakingWorkerBaseUrl, '');

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('fetches each staking endpoint once while every product refreshes its info', async () => {
        earnStakingWorkerBaseUrl.set(defaultEarnStakingWorkerBaseUrl);
        const fetchSpy = jest
            .spyOn(globalThis, 'fetch')
            .mockImplementation(input =>
                Promise.resolve(Response.json(ENDPOINT_RESPONSES[getPath(input)])),
            );

        await Promise.all(createAdapters().map(adapter => adapter.fetchProductInfo({})));

        expect(fetchSpy.mock.calls.map(([input]) => getPath(input)).toSorted()).toEqual([
            '/ada/pools?limit=1000',
            '/eth/stats',
            '/eth/validators-queue',
            '/sol/stats',
            '/trx/stats',
        ]);
    });
});

const stats: EthOrSolStats = { symbol: 'sol', apy: 6.24 };

type CreateSolanaProductsDeps = SolanaEverstakeNativeProductDeps;

const createProducts = (symbol: string) => [
    createSolanaEverstakeNativeProduct({
        networkSymbol: asNetworkSymbol(symbol),
        provider: everstakeProvider,
        messageSystemFeatures:
            symbol === 'sol' ? SOLANA_EVERSTAKE_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES : {},
        sdkSource: '1',
        ...createMockDeps<CreateSolanaProductsDeps>({
            getStakingStats: () => Promise.resolve(stats),
            getTrezorConnect: mockGetTrezorConnect,
            getTrezorBlockchain: mockGetTrezorBlockchain,
            getBlockchainUrl: null,
        }),
    }),
    createSolanaExternalNativeProduct({
        networkSymbol: asNetworkSymbol(symbol),
        managedProviders: [everstakeProvider],
    }),
];

describe('Solana products', () => {
    it.each(['sol', 'dsol'])('builds the Everstake and the external product for %s', symbol => {
        const products = createProducts(symbol);

        expect(products.map(product => product.descriptor.id)).toEqual([
            `${symbol}:${symbol}:everstake:native`,
            `${symbol}:${symbol}:external:native`,
        ]);
        products.forEach(product => {
            expect(stakingProductDescriptorSchema.safeParse(product.descriptor).success).toBe(true);
        });
    });

    it('gives mainnet Everstake staking its message-system keys', () => {
        const [everstake] = createProducts('sol');

        expect(everstake?.descriptor.messageSystemFeatures).toEqual({
            stake: 'sol.staking.stake',
            unstake: 'sol.staking.unstake',
            withdraw: 'sol.staking.claim',
        });
    });

    it('splits an account stake between the Everstake and the external product', () => {
        const account = mockSolanaStakingAccount('everstakeAndExternal');

        expect(
            createProducts('sol').map(
                product =>
                    product.getPosition({ account, productInfo: null, transactions: [] })?.balances
                        .staked,
            ),
        ).toEqual(['5000000000', '10000000000']);
    });

    it('gives devnet no message-system keys', () => {
        const [everstake] = createProducts('dsol');

        expect(everstake?.descriptor.messageSystemFeatures).toEqual({});
    });
});

describe('Cardano products', () => {
    const cardanoProducts = createAdapters().filter(
        product => product.descriptor.networkSymbol === 'ada',
    );

    it('gives every Cardano product the network message-system keys', () => {
        expect(cardanoProducts.map(product => product.descriptor.messageSystemFeatures)).toEqual([
            {
                stake: 'ada.staking.stake',
                unstake: 'ada.staking.unstake',
                claim: 'ada.staking.claim',
                vote: 'ada.staking.vote',
            },
            {
                unstake: 'ada.staking.unstake',
                claim: 'ada.staking.claim',
                vote: 'ada.staking.vote',
            },
            {
                unstake: 'ada.staking.unstake',
                claim: 'ada.staking.claim',
                vote: 'ada.staking.vote',
            },
        ]);
    });

    it.each([
        {
            scenario: 'everstake',
            provider: 'everstake',
            unstake: { min: '1005250000', max: '1005250000' },
            claim: { min: '5250000', max: '5250000' },
        },
        {
            scenario: 'fiveBinaries',
            provider: 'fivebinaries',
            unstake: { min: '1001000000', max: '1001000000' },
            claim: { min: '1000000', max: '1000000' },
        },
        // This account must vote for a DRep before it can unstake or claim.
        {
            scenario: 'externalPool',
            provider: 'external',
            unstake: { min: '1', max: '0' },
            claim: { min: '1', max: '0' },
        },
    ] as const)(
        'respects operation bounds on the $provider product',
        ({ scenario, provider, unstake, claim }) => {
            const product = cardanoProducts.find(
                ({ descriptor }) => descriptor.providerId === provider,
            );
            if (!product) throw new Error(`Missing Cardano product for ${provider}`);

            const account = mockCardanoStakingAccount(scenario);
            const position = product.getPosition({ account, productInfo: null, transactions: [] });
            const params = { account, position, options: {} };

            expect(position?.productId).toBe(product.descriptor.id);
            expect(product.getAmountBounds({ ...params, operation: 'unstake' })).toEqual(unstake);
            expect(product.getAmountBounds({ ...params, operation: 'claim' })).toEqual(claim);
            expect(product.getAmountBounds({ ...params, operation: 'vote' })).toEqual({
                min: '0',
                max: '0',
            });
            for (const operation of ['withdraw', 'redelegate'] as const) {
                expect(() => product.getAmountBounds({ ...params, operation })).toThrow(
                    new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported),
                );
            }
        },
    );

    it.each<{ scenario: CardanoStakingScenario; owner: string | null }>([
        { scenario: 'notDelegated', owner: null },
        { scenario: 'everstake', owner: 'ada:ada:everstake:native' },
        { scenario: 'everstakeNoRewards', owner: 'ada:ada:everstake:native' },
        { scenario: 'everstakeOtherPool', owner: 'ada:ada:everstake:native' },
        { scenario: 'everstakeMissingDrep', owner: 'ada:ada:everstake:native' },
        { scenario: 'everstakeAbstainDrep', owner: 'ada:ada:everstake:native' },
        { scenario: 'fiveBinaries', owner: 'ada:ada:fivebinaries:native' },
        { scenario: 'externalPool', owner: 'ada:ada:external:native' },
    ])('gives the $scenario stake key to one product at most', ({ scenario, owner }) => {
        const account = mockCardanoStakingAccount(scenario);

        expect(
            cardanoProducts.flatMap(product => {
                const position = product.getPosition({
                    account,
                    productInfo: null,
                    transactions: [],
                });

                return position === null ? [] : [position.productId];
            }),
        ).toEqual(owner === null ? [] : [owner]);
    });
});

describe('mobile platform support', () => {
    it('manages the Everstake Ethereum and Solana products and shows every other one read-only', () => {
        const supportByProduct = Object.fromEntries(
            createAdapters().map(
                ({ descriptor }) => [descriptor.id, descriptor.platforms.mobile] as const,
            ),
        );

        expect(supportByProduct).toEqual({
            'eth:eth:everstake:pooled': { access: 'manage' },
            'thod:thod:everstake:pooled': { access: 'manage' },
            'sol:sol:everstake:native': { access: 'manage' },
            'dsol:dsol:everstake:native': { access: 'manage' },
            'sol:sol:external:native': { access: 'read-only' },
            'dsol:dsol:external:native': { access: 'read-only' },
            'ada:ada:everstake:native': { access: 'read-only' },
            'ada:ada:fivebinaries:native': { access: 'read-only' },
            'ada:ada:external:native': { access: 'read-only' },
            'trx:trx:curated:native': { access: 'read-only' },
        });
    });
});
