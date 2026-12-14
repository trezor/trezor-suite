import {
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
    type StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import { mockStakingAccount } from '@suite-common/earn-staking-common/mocks';
import {
    type CardanoStakingScenario,
    mockCardanoStakingAccount,
} from '@suite-common/wallet-types/mocks';
import {
    mockGetTrezorBlockchain,
    mockGetTrezorConnect,
} from '@trezor/network-module-suite-common-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { everstakeProvider } from '../../../providers/everstake';
import { fivebinariesProvider } from '../../../providers/fivebinaries';
import { CARDANO_STAKING_MESSAGE_SYSTEM_FEATURES } from '../messageSystemFeatures';
import { createCardanoExternalNativeProduct } from './product';

const account = mockStakingAccount({ symbol: asNetworkSymbol('ada') });

const createExternalProduct = (managedProviders = [everstakeProvider, fivebinariesProvider]) =>
    createCardanoExternalNativeProduct({
        networkSymbol: asNetworkSymbol('ada'),
        managedProviders,
        messageSystemFeatures: CARDANO_STAKING_MESSAGE_SYSTEM_FEATURES,
        getTrezorConnect: mockGetTrezorConnect,
        getTrezorBlockchain: mockGetTrezorBlockchain,
    });

const getStakedBalance = (product: StakingProductAdapter, scenario: CardanoStakingScenario) =>
    product.getPosition({
        account: mockCardanoStakingAccount(scenario),
        productInfo: null,
        transactions: [],
    })?.balances.staked ?? null;

describe('createCardanoExternalNativeProduct', () => {
    it('builds the external product', () => {
        expect(createExternalProduct().descriptor.id).toBe('ada:ada:external:native');
    });

    it('derives the position of a stake key delegated to a pool no managed provider owns', () => {
        expect(getStakedBalance(createExternalProduct(), 'externalPool')).toBe('1002000000');
    });

    it.each(['everstake', 'fiveBinaries'] as const)(
        'leaves the %s stake key to its managed provider',
        scenario => {
            expect(getStakedBalance(createExternalProduct(), scenario)).toBeNull();
        },
    );

    it('owns every pool when no provider is managed', () => {
        expect(getStakedBalance(createExternalProduct([]), 'everstake')).toBe('1005250000');
    });

    it('does not bound a stake', () => {
        expect(() =>
            createExternalProduct().getAmountBounds({
                account,
                position: null,
                operation: 'stake',
                options: {},
            }),
        ).toThrow(new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported));
    });

    it('plans no stake, since an outside pool takes no new delegation here', async () => {
        await expect(
            createExternalProduct().planOperation({
                account: mockCardanoStakingAccount('externalPool'),
                position: null,
                productInfo: null,
                operation: 'stake',
                amount: null,
                options: {},
            }),
        ).rejects.toEqual(new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported));
    });

    it('refuses a reward withdrawal while the key votes for no DRep', async () => {
        await expect(
            createExternalProduct().planOperation({
                account: mockCardanoStakingAccount('externalPool'),
                position: null,
                productInfo: null,
                operation: 'claim',
                amount: null,
                options: {},
            }),
        ).rejects.toEqual(new StakingAdapterError('missing-drep'));
    });
});
