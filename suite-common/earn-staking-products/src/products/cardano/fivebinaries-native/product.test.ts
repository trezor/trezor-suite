import {
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
} from '@suite-common/earn-staking-common';
import { mockStakingAccount } from '@suite-common/earn-staking-common/mocks';
import { mockCardanoStakingAccount } from '@suite-common/wallet-types/mocks';
import {
    mockGetTrezorBlockchain,
    mockGetTrezorConnect,
} from '@trezor/network-module-suite-common-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { everstakeProvider } from '../../../providers/everstake';
import { fivebinariesProvider } from '../../../providers/fivebinaries';
import { CARDANO_STAKING_MESSAGE_SYSTEM_FEATURES } from '../messageSystemFeatures';
import { createCardanoFivebinariesNativeProduct } from './product';

const account = mockStakingAccount({ symbol: asNetworkSymbol('ada') });

const kitDeps = {
    getTrezorConnect: mockGetTrezorConnect,
    getTrezorBlockchain: mockGetTrezorBlockchain,
};

const createFiveBinariesProduct = () =>
    createCardanoFivebinariesNativeProduct({
        networkSymbol: asNetworkSymbol('ada'),
        provider: fivebinariesProvider,
        messageSystemFeatures: CARDANO_STAKING_MESSAGE_SYSTEM_FEATURES,
        ...kitDeps,
    });

describe('createCardanoFivebinariesNativeProduct', () => {
    it('builds the FiveBinaries product', () => {
        expect(createFiveBinariesProduct().descriptor.id).toBe('ada:ada:fivebinaries:native');
    });

    it('refuses a provider that is not retired', () => {
        expect(() =>
            createCardanoFivebinariesNativeProduct({
                networkSymbol: asNetworkSymbol('ada'),
                provider: everstakeProvider,
                messageSystemFeatures: {},
                ...kitDeps,
            }),
        ).toThrow('everstake has no retired ada pool');
    });

    it('derives the position of a stake key delegated to its pools only', () => {
        const product = createFiveBinariesProduct();

        expect(
            product.getPosition({
                account: mockCardanoStakingAccount('fiveBinaries'),
                productInfo: null,
                transactions: [],
            }),
        ).toMatchObject({
            productId: 'ada:ada:fivebinaries:native',
            warnings: [{ code: 'outdated-provider', providerId: 'fivebinaries' }],
        });
        expect(
            product.getPosition({
                account: mockCardanoStakingAccount('everstake'),
                productInfo: null,
                transactions: [],
            }),
        ).toBeNull();
    });

    it('does not bound a stake', () => {
        expect(() =>
            createFiveBinariesProduct().getAmountBounds({
                account,
                position: null,
                operation: 'stake',
                options: {},
            }),
        ).toThrow(new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported));
    });

    it('plans no stake, since a retired pool takes no new delegation', async () => {
        await expect(
            createFiveBinariesProduct().planOperation({
                account: mockCardanoStakingAccount('fiveBinaries'),
                position: null,
                productInfo: null,
                operation: 'stake',
                amount: null,
                options: {},
            }),
        ).rejects.toEqual(new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported));
    });

    it('plans a deregistration of the stake key', async () => {
        await expect(
            createFiveBinariesProduct().planOperation({
                account: mockCardanoStakingAccount('fiveBinaries'),
                position: null,
                productInfo: null,
                operation: 'unstake',
                amount: null,
                options: {},
            }),
        ).resolves.toMatchObject({
            operation: 'unstake',
            steps: [{ id: 'deregister', review: 'device-only' }],
        });
    });
});
