import {
    mockStakingPosition,
    mockStakingProductDescriptor,
    mockStakingProvider,
} from '@suite-common/earn-staking-common/mocks';
import { accountsActions } from '@suite-common/wallet-core';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { stakingActions, stakingInitialState, stakingReducer } from './stakingReducer';

const eth = mockStakingProductDescriptor();
const sol = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('sol'), type: 'native' });
const accountKey = mockAccountKey({ symbol: asNetworkSymbol('eth') });
const otherAccountKey = mockAccountKey({ descriptor: 'other', symbol: asNetworkSymbol('eth') });

const everstake = mockStakingProvider();
const providers = [everstake];

const registered = stakingReducer(
    stakingInitialState,
    stakingActions.productsRegistered({ platform: 'desktop', descriptors: [eth, sol], providers }),
);

describe('stakingReducer', () => {
    it('starts without a platform, products or positions', () => {
        expect(stakingReducer(undefined, { type: 'init' })).toEqual(stakingInitialState);
    });

    describe('productsRegistered', () => {
        it('stores the platform, the descriptors and the providers', () => {
            expect(registered.platform).toBe('desktop');
            expect(registered.products).toEqual({ [eth.id]: eth, [sol.id]: sol });
            expect(registered.providers).toEqual({ [everstake.id]: everstake });
        });

        it('replaces the descriptors when products are registered again', () => {
            const updatedEth = mockStakingProductDescriptor({ rateKind: 'apr' });
            const state = stakingReducer(
                registered,
                stakingActions.productsRegistered({
                    platform: 'mobile',
                    descriptors: [updatedEth],
                    providers: [],
                }),
            );

            expect(state.platform).toBe('mobile');
            expect(state.products).toEqual({ [eth.id]: updatedEth });
            expect(state.providers).toEqual({});
        });

        it('keeps positions', () => {
            const synced = stakingReducer(
                registered,
                stakingActions.positionsSynced({
                    accountKey,
                    positions: [mockStakingPosition()],
                    transactions: {},
                }),
            );
            const state = stakingReducer(
                synced,
                stakingActions.productsRegistered({
                    platform: 'desktop',
                    descriptors: [eth],
                    providers,
                }),
            );

            expect(state.positions).toBe(synced.positions);
        });
    });

    describe('positionsSynced', () => {
        const ethPosition = mockStakingPosition();
        const solPosition = mockStakingPosition({ productId: sol.id, lockup: 'liquid' });
        const synced = stakingReducer(
            registered,
            stakingActions.positionsSynced({
                accountKey,
                positions: [ethPosition, solPosition],
                transactions: {},
            }),
        );

        it('stores positions by product', () => {
            expect(synced.positions[accountKey]).toEqual({
                [eth.id]: ethPosition,
                [sol.id]: solPosition,
            });
        });

        it('keeps the account map when nothing changed', () => {
            const state = stakingReducer(
                synced,
                stakingActions.positionsSynced({
                    accountKey,
                    positions: [
                        mockStakingPosition({ productId: sol.id, lockup: 'liquid' }),
                        mockStakingPosition(),
                    ],
                    transactions: {},
                }),
            );

            expect(state.positions[accountKey]).toBe(synced.positions[accountKey]);
            expect(state).toBe(synced);
        });

        it('keeps an unchanged position when another one changed', () => {
            const changedSol = mockStakingPosition({ productId: sol.id, lockup: 'locked' });
            const state = stakingReducer(
                synced,
                stakingActions.positionsSynced({
                    accountKey,
                    positions: [mockStakingPosition(), changedSol],
                    transactions: {},
                }),
            );

            expect(state.positions[accountKey]).not.toBe(synced.positions[accountKey]);
            expect(state.positions[accountKey]?.[eth.id]).toBe(
                synced.positions[accountKey]?.[eth.id],
            );
            expect(state.positions[accountKey]?.[sol.id]).toEqual(changedSol);
        });

        it('drops products that stop reporting a position', () => {
            const state = stakingReducer(
                synced,
                stakingActions.positionsSynced({
                    accountKey,
                    positions: [ethPosition],
                    transactions: {},
                }),
            );

            expect(Object.keys(state.positions[accountKey] ?? {})).toEqual([eth.id]);
        });

        it('removes the account when no position is left', () => {
            const state = stakingReducer(
                synced,
                stakingActions.positionsSynced({ accountKey, positions: [], transactions: {} }),
            );

            expect(state.positions).toEqual({});
        });

        it('keeps other accounts untouched', () => {
            const state = stakingReducer(
                synced,
                stakingActions.positionsSynced({
                    accountKey: otherAccountKey,
                    positions: [ethPosition],
                    transactions: {},
                }),
            );

            expect(state.positions[accountKey]).toBe(synced.positions[accountKey]);
            expect(state.positions[otherAccountKey]).toEqual({ [eth.id]: ethPosition });
        });
    });

    it('drops the positions of removed accounts only', () => {
        const removed = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
        const kept = mockWalletAccount({ symbol: asNetworkSymbol('sol') });
        const synced = [removed, kept].reduce(
            (state, account) =>
                stakingReducer(
                    state,
                    stakingActions.positionsSynced({
                        accountKey: account.key,
                        positions: [mockStakingPosition()],
                        transactions: {},
                    }),
                ),
            registered,
        );
        const state = stakingReducer(synced, accountsActions.removeAccount([removed]));

        expect(Object.keys(state.positions)).toEqual([kept.key]);
        expect(state.positions[kept.key]).toBe(synced.positions[kept.key]);
    });

    describe('staking transactions', () => {
        const history = [{ txid: '0xstake', operation: 'stake' as const }];
        const sync = (transactions: Record<string, typeof history>, key = accountKey) =>
            stakingActions.positionsSynced({ accountKey: key, positions: [], transactions });

        it('keeps the staking history of an account by product, with or without a position', () => {
            const state = stakingReducer(registered, sync({ [eth.id]: history }));

            expect(state.transactions).toEqual({ [accountKey]: { [eth.id]: history } });
            expect(state.positions).toEqual({});
        });

        it('keeps the history by reference while nothing changes, and drops it once empty', () => {
            const synced = stakingReducer(registered, sync({ [eth.id]: history }));
            const same = stakingReducer(synced, sync({ [eth.id]: [...history] }));

            expect(same.transactions[accountKey]).toBe(synced.transactions[accountKey]);

            expect(stakingReducer(same, sync({})).transactions).toEqual({});
        });

        it('drops the history of a removed account', () => {
            const removed = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
            const synced = stakingReducer(registered, sync({ [eth.id]: history }, removed.key));

            expect(
                stakingReducer(synced, accountsActions.removeAccount([removed])).transactions,
            ).toEqual({});
        });
    });
});
