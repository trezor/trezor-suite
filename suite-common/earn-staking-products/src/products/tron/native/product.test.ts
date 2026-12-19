import type { TrxStats } from '@suite-common/earn-staking-api';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingAccount } from '@suite-common/earn-staking-common/mocks';
import {
    MOCK_STAKING_NOW_SECONDS,
    MOCK_TRON_LUGANODES_SR,
    mockTronStakingAccount,
} from '@suite-common/wallet-types/mocks';
import { createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES } from './messageSystemFeatures';
import { toTronResourceOptions } from './options';
import { type TronNativeProductDeps, createTronNativeProduct } from './product';
import { everstakeProvider } from '../../../providers/everstake';
import { luganodesProvider } from '../../../providers/luganodes';
import { p2pProvider } from '../../../providers/p2p';

const trxStats: TrxStats = [
    {
        address: MOCK_TRON_LUGANODES_SR,
        name: 'Luganodes',
        url: 'https://luganodes.com',
        apr: 3.252901,
    },
];

const createDeps = () =>
    createMockDeps<TronNativeProductDeps>({
        getTronStakingStats: () => Promise.resolve(trxStats),
        getTrezorConnect: null,
        getTrezorBlockchain: null,
        reportStakingTxIds: null,
        errorReporter: { captureMessage: null, captureException: null },
    });

const createCuratedProduct = (deps = createDeps()) =>
    createTronNativeProduct({
        networkSymbol: asNetworkSymbol('trx'),
        providers: [luganodesProvider, p2pProvider],
        messageSystemFeatures: TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES,
        ...deps,
    });

describe('createTronNativeProduct', () => {
    beforeAll(() => {
        jest.useFakeTimers().setSystemTime(MOCK_STAKING_NOW_SECONDS * 1000);
    });

    afterAll(() => {
        jest.useRealTimers();
    });

    it('builds the curated product', () => {
        expect(createCuratedProduct().descriptor.id).toBe('trx:trx:curated:native');
    });

    it('refuses providers without a Tron representative', () => {
        expect(() =>
            createTronNativeProduct({
                networkSymbol: asNetworkSymbol('trx'),
                providers: [everstakeProvider],
                messageSystemFeatures: {},
                ...createDeps(),
            }),
        ).toThrow('no trx super representative to vote for');
    });

    it('fetches the product info through the injected client', async () => {
        const deps = createDeps();

        await expect(createCuratedProduct(deps).fetchProductInfo({})).resolves.toMatchObject({
            rate: 3.252901,
            exitPeriodDays: 14,
            targets: [{ address: MOCK_TRON_LUGANODES_SR, providerId: 'luganodes' }],
        });
        expect(deps.getTronStakingStats).toHaveBeenCalledTimes(1);
    });

    it('derives the position of a Tron account', () => {
        expect(
            createCuratedProduct().getPosition({
                account: mockTronStakingAccount('votedSplit'),
                productInfo: null,
                transactions: [],
            }),
        ).toMatchObject({
            productId: 'trx:trx:curated:native',
            status: 'active',
            balances: { staked: '1000000000' },
        });
    });

    it('plans a stake through its write members: a freeze that confirms, then the vote', async () => {
        const account = mockTronStakingAccount('none');

        await expect(
            createCuratedProduct().planOperation({
                account,
                position: null,
                productInfo: null,
                operation: 'stake',
                amount: stakingAmountSchema.parse('100000000'),
                options: toTronResourceOptions('bandwidth'),
            }),
        ).resolves.toMatchObject({
            steps: [
                { id: 'freeze', awaitConfirmation: true },
                { id: 'vote', awaitConfirmation: false },
            ],
        });
    });

    it('bounds a stake by the product limits', () => {
        expect(
            createCuratedProduct().getAmountBounds({
                account: mockStakingAccount({
                    symbol: asNetworkSymbol('trx'),
                    balance: '100000000',
                    availableBalance: '100000000',
                }),
                position: null,
                operation: 'stake',
                options: {},
            }),
        ).toEqual({ min: '1000000', max: '99500000' });
    });
});
