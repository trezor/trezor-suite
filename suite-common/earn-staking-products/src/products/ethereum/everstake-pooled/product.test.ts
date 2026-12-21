import type { EthOrSolStats, EthValidatorsQueue } from '@suite-common/earn-staking-api';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingFeeInfo,
    mockStakingRunOnDevice,
} from '@suite-common/earn-staking-common/mocks';
import { mockEthereumStakingAccount } from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type { TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import {
    mockGetTrezorBlockchain,
    mockGetTrezorConnect,
} from '@trezor/network-module-suite-common-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { ok } from '@trezor/type-utils';

import {
    type EthereumEverstakePooledProductDeps,
    createEthereumEverstakePooledProduct,
} from './product';

const stats: EthOrSolStats = { symbol: 'eth', apy: 3.08, nextRewardPayout: 432_000 };
const queue: EthValidatorsQueue = { addingDelay: 86_400, activationTime: 259_200 };

const createDeps = () =>
    createMockDeps<EthereumEverstakePooledProductDeps>({
        getStakingStats: () => Promise.resolve(stats),
        getEthereumValidatorsQueue: () => Promise.resolve(queue),
        getTrezorConnect: mockGetTrezorConnect,
        getTrezorBlockchain: mockGetTrezorBlockchain,
    });

const HOODI_POOL = '0x7967AcFc9EB46cA2d20076B61B05e224F2d0B8b3';
const TXID = '0x9f1c5d4c2a4e3f7b6c8d9e0f1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d';
// Connect answers the signed bytes as hex, which the broadcast hashes for its txid.
const SIGNED_TX =
    '0x02f8700180843b9aca00850430e2340083035b6094d523794c879d9ec028960a231f866758e405be34';
const account = mockStakingAccount({
    symbol: asNetworkSymbol('thod'),
    availableBalance: '3000000000000000000',
});

// A device and a backend answering every call of a stake, so the product runs end to end.
const createScriptedDeps = () => {
    const blockchain = {
        estimateFee: mock<TrezorBlockchainApi['estimateFee']>(() =>
            Promise.resolve(
                ok({
                    blockTime: 12,
                    minFee: 1,
                    maxFee: 100,
                    minPriorityFee: 1,
                    levels: [{ feePerUnit: '2100000000', feeLimit: '300000' }],
                }),
            ),
        ),
        getAccountInfo: mock<TrezorBlockchainApi['getAccountInfo']>(() =>
            Promise.resolve(
                ok({
                    descriptor: account.descriptor,
                    balance: account.balance,
                    availableBalance: account.availableBalance,
                    empty: false,
                    history: { total: 1, unconfirmed: 0 },
                    misc: { nonce: '7', confirmedNonce: '7' },
                }),
            ),
        ),
        pushTransaction: mock<TrezorBlockchainApi['pushTransaction']>(() =>
            Promise.resolve(ok({ txid: TXID })),
        ),
    };
    const connect = {
        ethereumSignTransaction: mock<TrezorConnectCoreMethods['ethereumSignTransaction']>(() =>
            Promise.resolve(ok({ v: '0x0', r: '0x1', s: '0x2', serializedTx: SIGNED_TX })),
        ),
    };

    return {
        ...createMockDeps<EthereumEverstakePooledProductDeps>({
            getStakingStats: () => Promise.resolve(stats),
            getEthereumValidatorsQueue: () => Promise.resolve(queue),
            getTrezorConnect: () => connect,
            getTrezorBlockchain: () => blockchain,
        }),
        blockchain,
        connect,
    };
};

describe('createEthereumEverstakePooledProduct', () => {
    it.each(['eth', 'thod'])('describes the %s product', symbol => {
        const product = createEthereumEverstakePooledProduct({
            networkSymbol: asNetworkSymbol(symbol),
            sdkSource: '1',
            ...createDeps(),
        });

        expect(product.descriptor.id).toBe(`${symbol}:${symbol}:everstake:pooled`);
    });

    it('refuses a network without an Everstake pool contract', () => {
        expect(() =>
            createEthereumEverstakePooledProduct({
                networkSymbol: asNetworkSymbol('sol'),
                sdkSource: '1',
                ...createDeps(),
            }),
        ).toThrow('Everstake has no pool contract on sol');
    });

    it('fetches the product info through the injected client', async () => {
        const deps = createDeps();
        const product = createEthereumEverstakePooledProduct({
            networkSymbol: asNetworkSymbol('eth'),
            sdkSource: '1',
            ...deps,
        });

        await expect(product.fetchProductInfo({})).resolves.toMatchObject({
            rate: 3.08,
            entryPeriodDays: 4,
        });
        expect(deps.getStakingStats).toHaveBeenCalledTimes(1);
        expect(deps.getEthereumValidatorsQueue).toHaveBeenCalledTimes(1);
    });

    it('fetches the Hoodi product info with the mainnet periods and no rate', async () => {
        const product = createEthereumEverstakePooledProduct({
            networkSymbol: asNetworkSymbol('thod'),
            sdkSource: '1',
            ...createDeps(),
        });

        await expect(product.fetchProductInfo({})).resolves.toMatchObject({
            rate: null,
            entryPeriodDays: 4,
        });
    });

    it('derives the position of an account with an Everstake pool', () => {
        const product = createEthereumEverstakePooledProduct({
            networkSymbol: asNetworkSymbol('eth'),
            sdkSource: '1',
            ...createDeps(),
        });

        expect(
            product.getPosition({
                account: mockEthereumStakingAccount('active'),
                productInfo: null,
                transactions: [],
            }),
        ).toMatchObject({
            productId: 'eth:eth:everstake:pooled',
            status: 'active',
            targets: [{ address: '0xD523794C879D9eC028960a231F866758e405bE34' }],
        });
        expect(
            product.getPosition({
                account: mockStakingAccount(),
                productInfo: null,
                transactions: [],
            }),
        ).toBeNull();
    });

    it.each([
        { symbol: 'eth', min: '10000000000000000' },
        { symbol: 'thod', min: '100000000000000000' },
    ])('bounds a %s stake by the minimum of its own pool', ({ symbol, min }) => {
        const product = createEthereumEverstakePooledProduct({
            networkSymbol: asNetworkSymbol(symbol),
            sdkSource: '1',
            ...createDeps(),
        });

        expect(
            product.getAmountBounds({
                account: mockStakingAccount({ balance: '1000000000000000000' }),
                position: null,
                operation: 'stake',
                options: {},
            }),
        ).toEqual({ min, max: '995000000000000000' });
    });

    it('plans, composes, signs and broadcasts a stake on Hoodi through the EVM kit', async () => {
        const deps = createScriptedDeps();
        const product = createEthereumEverstakePooledProduct({
            networkSymbol: asNetworkSymbol('thod'),
            sdkSource: '111',
            ...deps,
        });
        const amount = stakingAmountSchema.parse('1000000000000000000');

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
            getAccount: () => account,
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

        expect(deps.blockchain.estimateFee).toHaveBeenCalledWith(
            expect.objectContaining({
                coin: 'thod',
                request: expect.objectContaining({
                    specific: expect.objectContaining({
                        to: HOODI_POOL,
                        data: '0x3a29dbae000000000000000000000000000000000000000000000000000000000000006f',
                    }),
                }),
            }),
        );
        expect(deps.connect.ethereumSignTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                path: account.path,
                transaction: expect.objectContaining({
                    to: HOODI_POOL,
                    chainId: 560_048,
                    nonce: '0x7',
                }),
                chunkify: true,
            }),
        );
        expect(signedStep).toEqual({
            serializedTx: SIGNED_TX,
            details: { kind: 'ethereum', nonce: '7' },
        });
        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ tx: SIGNED_TX, disableAlternativeRPC: false }),
        );
        expect(broadcast).toMatchObject({
            txid: TXID,
            pendingTransaction: { type: 'sent', amount, ethereumSpecific: { nonce: 7 } },
        });
    });
});
