import type { AdaPools } from '@suite-common/earn-staking-api';
import {
    StakingAdapterError,
    type StakingProvider,
    stakingProviderSchema,
    toCardanoDrepOptions,
} from '@suite-common/earn-staking-common';
import { mockStakingAccount } from '@suite-common/earn-staking-common/mocks';
import {
    MOCK_CARDANO_EVERSTAKE_OTHER_POOL,
    MOCK_CARDANO_EVERSTAKE_POOL,
    mockCardanoStakingAccount,
} from '@suite-common/wallet-types/mocks';
import { createMockDeps } from '@trezor/dependency-injection';
import { CARDANO_ALWAYS_ABSTAIN_DREP_ID } from '@trezor/network-cardano-suite-common';
import {
    mockGetTrezorBlockchain,
    mockGetTrezorConnect,
} from '@trezor/network-module-suite-common-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { everstakeProvider } from '../../../providers/everstake';
import { fivebinariesProvider } from '../../../providers/fivebinaries';
import { luganodesProvider } from '../../../providers/luganodes';
import { CARDANO_EVERSTAKE_DEFAULT_POOL_ID } from '../constants';
import { CARDANO_EVERSTAKE_NATIVE_MESSAGE_SYSTEM_FEATURES } from '../messageSystemFeatures';
import {
    type CardanoEverstakeNativeProductDeps,
    createCardanoEverstakeNativeProduct,
} from './product';

const adaPools: AdaPools = {
    pools: [{ apy: 2.06, saturation: 62.64, id: MOCK_CARDANO_EVERSTAKE_POOL }],
};

const createDeps = () =>
    createMockDeps<CardanoEverstakeNativeProductDeps>({
        getCardanoPools: () => Promise.resolve(adaPools),
        getTrezorConnect: mockGetTrezorConnect,
        getTrezorBlockchain: mockGetTrezorBlockchain,
    });

const createEverstakeProduct = (deps = createDeps()) =>
    createCardanoEverstakeNativeProduct({
        networkSymbol: asNetworkSymbol('ada'),
        provider: everstakeProvider,
        messageSystemFeatures: CARDANO_EVERSTAKE_NATIVE_MESSAGE_SYSTEM_FEATURES,
        ...deps,
    });

describe('createCardanoEverstakeNativeProduct', () => {
    it('builds the Everstake product', () => {
        expect(createEverstakeProduct().descriptor.id).toBe('ada:ada:everstake:native');
    });

    it.each([
        { name: 'a provider without a Cardano pool', provider: luganodesProvider },
        { name: 'a provider that is not active', provider: fivebinariesProvider },
    ])('refuses $name', ({ provider }) => {
        expect(() =>
            createCardanoEverstakeNativeProduct({
                networkSymbol: asNetworkSymbol('ada'),
                provider,
                messageSystemFeatures: {},
                ...createDeps(),
            }),
        ).toThrow(`${provider.id} has no ada pool`);
    });

    it('refuses a provider that does not run the default pool', () => {
        const provider: StakingProvider = stakingProviderSchema.parse({
            ...everstakeProvider,
            identities: { ada: [MOCK_CARDANO_EVERSTAKE_OTHER_POOL] },
        });

        expect(() =>
            createCardanoEverstakeNativeProduct({
                networkSymbol: asNetworkSymbol('ada'),
                provider,
                messageSystemFeatures: {},
                ...createDeps(),
            }),
        ).toThrow('everstake does not run the default ada pool');
    });

    it('fetches the product info through the injected client', async () => {
        const deps = createDeps();

        await expect(createEverstakeProduct(deps).fetchProductInfo({})).resolves.toMatchObject({
            rate: 2.06,
            exitPeriodDays: 5,
            targets: [{ address: MOCK_CARDANO_EVERSTAKE_POOL, providerId: 'everstake' }],
        });
        expect(deps.getCardanoPools).toHaveBeenCalledTimes(1);
    });

    it('derives the position of a stake key delegated to its pools only', () => {
        const product = createEverstakeProduct();

        expect(
            product.getPosition({
                account: mockCardanoStakingAccount('everstake'),
                productInfo: null,
                transactions: [],
            }),
        ).toMatchObject({ productId: 'ada:ada:everstake:native', status: 'active' });
        expect(
            product.getPosition({
                account: mockCardanoStakingAccount('fiveBinaries'),
                productInfo: null,
                transactions: [],
            }),
        ).toBeNull();
    });

    it('bounds a stake at the available balance the delegation covers', () => {
        expect(
            createEverstakeProduct().getAmountBounds({
                account: mockStakingAccount({
                    symbol: asNetworkSymbol('ada'),
                    availableBalance: '1000000000',
                }),
                position: null,
                operation: 'stake',
                options: {},
            }),
        ).toEqual({ min: '1000000000', max: '1000000000' });
    });

    it('plans a first stake to the default pool while no product info is cached', async () => {
        const plan = await createEverstakeProduct().planOperation({
            account: mockCardanoStakingAccount('notDelegated'),
            position: null,
            productInfo: null,
            operation: 'stake',
            amount: null,
            options: toCardanoDrepOptions({ kind: 'drep', drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID }),
        });

        expect(plan.targets).toEqual([
            { address: CARDANO_EVERSTAKE_DEFAULT_POOL_ID, providerId: 'everstake' },
        ]);
        expect(plan.steps).toMatchObject([
            {
                review: 'device-only',
                payload: {
                    kind: 'delegate',
                    register: true,
                    drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID,
                },
            },
        ]);
    });

    it('refuses an operation the product does not offer', async () => {
        await expect(
            createEverstakeProduct().planOperation({
                account: mockCardanoStakingAccount('everstake'),
                position: null,
                productInfo: null,
                operation: 'withdraw',
                amount: null,
                options: {},
            }),
        ).rejects.toEqual(new StakingAdapterError('operation-not-supported'));
    });
});
