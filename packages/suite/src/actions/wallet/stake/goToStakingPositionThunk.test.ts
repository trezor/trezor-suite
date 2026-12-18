import { type GotoThunkDeps, gotoThunk } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { type StakingProductId, stakingProviderIdSchema } from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type AccountKey } from '@suite-common/wallet-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { goToStakingPositionThunk } from './goToStakingPositionThunk';
import { type MockSuiteState } from '../../../../mocks/mockInitialAppState';
import {
    ETH,
    SOL,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    products,
    solProduct,
} from '../../../components/earn/dashboard/staking/earnStakingTableTestState';

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH', index: 1 });
const solAccount = mockAccount({ symbol: SOL, descriptor: 'SOL' });
const btcAccount = mockAccount({ symbol: asNetworkSymbol('btc'), descriptor: 'BTC' });

// Stake with validators Suite does not offer counts in no total, so it is not what the account's
// staking is shown on.
const solExternalProduct = mockStakingProductDescriptor({
    networkSymbol: SOL,
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    operations: [],
    isCountedInAccountTotals: false,
});

// A second normal account of Ethereum, after the first in the list, which has no position.
const ethFirstAccount = mockAccount({ symbol: ETH, descriptor: 'ETH0', index: 0 });
const ethLedgerAccount = mockAccount({
    symbol: ETH,
    descriptor: 'ETHLEDGER',
    accountType: 'ledger',
});

const goTo = (
    params: ({ accountKey: AccountKey } | { symbol: NetworkSymbol }) & {
        productId?: StakingProductId;
        replace?: boolean;
    },
    accounts = [ethAccount, solAccount, btcAccount],
) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts,
        descriptors: [...products, solExternalProduct],
        positions: {
            [ethAccount.key]: [mockStakedPosition(ethProduct.id, '1000000000000000000')],
            [solAccount.key]: [mockStakedPosition(solExternalProduct.id, '3000000000')],
        },
    });
    const { services, extra } = createTestCompositionRoot<
        { services: GotoThunkDeps['services'] },
        MockSuiteState
    >({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({ suiteRouterHistory: mockSuiteRouterHistory() }),
    });
    const { actions, dispatch } = createMockDispatch({ getState: services.store.getState, extra });

    dispatch(goToStakingPositionThunk({ ...params, anchor: '@test/anchor' }));

    return actions;
};

const gotoPending = (params: object) =>
    expect.objectContaining({
        type: gotoThunk.pending.type,
        meta: expect.objectContaining({
            arg: expect.objectContaining({
                routeName: 'earn-staking-position',
                params,
                anchor: '@test/anchor',
            }),
        }),
    });

describe('goToStakingPositionThunk', () => {
    it('opens the product of the account counted position', () => {
        expect(goTo({ accountKey: ethAccount.key })).toContainEqual(
            gotoPending({
                symbol: ETH,
                accountIndex: 1,
                accountType: 'normal',
                productId: ethProduct.id,
            }),
        );
    });

    it('swaps the current history entry for the page when asked to', () => {
        expect(goTo({ accountKey: ethAccount.key, replace: true })).toContainEqual(
            expect.objectContaining({
                type: gotoThunk.pending.type,
                meta: expect.objectContaining({
                    arg: expect.objectContaining({
                        routeName: 'earn-staking-position',
                        replace: true,
                    }),
                }),
            }),
        );
    });

    it('opens the explicitly selected product instead of the default product', () => {
        expect(
            goTo({ accountKey: solAccount.key, productId: solExternalProduct.id }),
        ).toContainEqual(
            gotoPending({
                symbol: SOL,
                accountIndex: 0,
                accountType: 'normal',
                productId: solExternalProduct.id,
            }),
        );
    });

    it('opens the product the network stakes on without a counted position', () => {
        expect(goTo({ accountKey: solAccount.key })).toContainEqual(
            gotoPending({
                symbol: SOL,
                accountIndex: 0,
                accountType: 'normal',
                productId: solProduct.id,
            }),
        );
    });

    it.each([
        ['an account of a network without staking', btcAccount.key],
        ['an unknown account', 'unknown-account-key' as AccountKey],
    ])('opens nothing for %s', (_name, accountKey) => {
        expect(goTo({ accountKey })).not.toContainEqual(
            expect.objectContaining({ type: gotoThunk.pending.type }),
        );
    });

    describe('by symbol', () => {
        it('opens the first normal account of the network, as the buy does', () => {
            expect(
                goTo({ symbol: ETH }, [ethLedgerAccount, ethAccount, ethFirstAccount]),
            ).toContainEqual(
                gotoPending({
                    symbol: ETH,
                    accountIndex: 0,
                    accountType: 'normal',
                    productId: ethProduct.id,
                }),
            );
        });

        it('falls back to another normal account of the network before any other', () => {
            expect(goTo({ symbol: ETH }, [ethLedgerAccount, ethAccount])).toContainEqual(
                gotoPending({
                    symbol: ETH,
                    accountIndex: 1,
                    accountType: 'normal',
                    productId: ethProduct.id,
                }),
            );
        });
    });
});
