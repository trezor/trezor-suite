import type { EthOrSolStats } from '@suite-common/earn-staking-api';
import {
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
} from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingFeeInfo,
    mockStakingPlan,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import {
    MOCK_SOLANA_EVERSTAKE_VALIDATOR,
    mockSolanaStakingAccount,
} from '@suite-common/wallet-types/mocks';
import { createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type SolanaEverstakeNativeProductDeps,
    createSolanaEverstakeNativeProduct,
} from './product';
import { everstakeProvider } from '../../../providers/everstake';
import { externalProvider } from '../../../providers/external';
import { luganodesProvider } from '../../../providers/luganodes';

const stats: EthOrSolStats = { symbol: 'sol', apy: 6.24 };

const createDeps = () =>
    createMockDeps<SolanaEverstakeNativeProductDeps>({
        getStakingStats: () => Promise.resolve(stats),
    });

const createEverstakeProduct = (symbol = 'sol', deps = createDeps()) =>
    createSolanaEverstakeNativeProduct({
        networkSymbol: asNetworkSymbol(symbol),
        provider: everstakeProvider,
        messageSystemFeatures: {},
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

    it('has no operations yet', async () => {
        await expect(
            createEverstakeProduct().composeStep({
                account: mockStakingAccount({ symbol: asNetworkSymbol('sol') }),
                plan: mockStakingPlan(),
                step: mockStakingStep(),
                transactions: [],
                productInfo: null,
                customFee: null,
                feeInfo: mockStakingFeeInfo(),
                options: {},
            }),
        ).rejects.toEqual(new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notImplemented));
    });
});
