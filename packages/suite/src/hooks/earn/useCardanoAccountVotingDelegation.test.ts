import { type UnknownAction } from '@reduxjs/toolkit';
import { act, renderHook } from '@testing-library/react';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { FIVE_BINARIES_POOLS } from '@suite-common/wallet-config';
import { CARDANO_EVERSTAKE_DREP } from '@suite-common/wallet-constants';
import {
    DEFAULT_VOTING_OPTION,
    prepareStakeReducer,
    stakeActions,
    stakeInitialState,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { getIndexOrThrow } from '@trezor/utils';

import { renderHookWithProviders } from '#src/support/test-utils/hooksHelper';

import {
    useCardanoAccountVotingDelegation,
    useSeededCardanoVotingDelegation,
} from './useCardanoAccountVotingDelegation';
import { type MockSuiteState, mockInitialAppState } from '../../../mocks/mockInitialAppState';

const stakeReducer = prepareStakeReducer({});

// Not the Everstake DRep: its legacy spelling normalises to CARDANO_EVERSTAKE_DREP.
const CUSTOM_DREP_ID = 'drep1g2d3y3skgr806wj2ryhhc5ca3akx6vmppde87jq7kgknjmv589e';
const PREDEFINED_DREP_ID = 'drep_always_abstain';
const ACCOUNT_KEY = 'ada-account-key' as AccountKey;
const OTHER_ACCOUNT_KEY = 'other-ada-account-key' as AccountKey;

const createCardanoAccount = (
    drepId: string | null,
    isStakingActive = true,
    key = ACCOUNT_KEY,
): Account =>
    ({
        key,
        index: 0,
        symbol: asNetworkSymbol('ada'),
        networkType: 'cardano',
        misc: {
            staking: {
                isActive: isStakingActive,
                drep: drepId === null ? null : { drep_id: drepId },
            },
        },
    }) as unknown as Account;

describe('useCardanoAccountVotingDelegation', () => {
    it('returns undefined for an account with no vote delegation, so the options keep their own default', () => {
        const { result } = renderHook(() =>
            useCardanoAccountVotingDelegation(createCardanoAccount(null)),
        );

        expect(result.current).toBeUndefined();
    });

    it('keeps a custom DRep without re-delegating to it', () => {
        const { result } = renderHook(() =>
            useCardanoAccountVotingDelegation(createCardanoAccount(CUSTOM_DREP_ID)),
        );

        expect(result.current).toEqual({ type: 'current' });
    });

    it('keeps the Everstake DRep without re-delegating to it', () => {
        const { result } = renderHook(() =>
            useCardanoAccountVotingDelegation(createCardanoAccount(CARDANO_EVERSTAKE_DREP.bech32)),
        );

        expect(result.current).toEqual({ type: 'current' });
    });

    it('keeps a predefined DRep, which no vote delegation certificate can express', () => {
        const { result } = renderHook(() =>
            useCardanoAccountVotingDelegation(createCardanoAccount(PREDEFINED_DREP_ID)),
        );

        expect(result.current).toEqual({ type: 'current' });
    });

    it('returns undefined for an unregistered account, whose reported delegation is stale', () => {
        const { result } = renderHook(() =>
            useCardanoAccountVotingDelegation(createCardanoAccount(CUSTOM_DREP_ID, false)),
        );

        expect(result.current).toBeUndefined();
    });

    it('returns undefined for a non-cardano account', () => {
        const ethereumAccount = {
            networkType: 'ethereum',
            misc: { nonce: '0' },
        } as unknown as Account;

        const { result } = renderHook(() => useCardanoAccountVotingDelegation(ethereumAccount));

        expect(result.current).toBeUndefined();
    });

    it('keeps the same reference across re-renders, so the options effect does not re-run', () => {
        const { result, rerender } = renderHook(() =>
            useCardanoAccountVotingDelegation(createCardanoAccount(CUSTOM_DREP_ID)),
        );
        const firstResult = result.current;

        rerender();

        expect(result.current).toBe(firstResult);
    });
});

describe('useSeededCardanoVotingDelegation', () => {
    const renderSeededHook = (account: Account) => {
        const preloadedState = {
            ...mockInitialAppState,
            wallet: { ...mockInitialAppState.wallet, stake: stakeInitialState },
        };

        const { services } = createTestCompositionRoot<void, MockSuiteState>({
            preloadedState,
            // The real stake reducer, so that seeding reads back the selection it just wrote.
            reducer: (state = preloadedState, action: UnknownAction) => ({
                ...state,
                wallet: { ...state.wallet, stake: stakeReducer(state.wallet.stake, action) },
            }),
            serializableCheck: { ignoredActions: [] },
        });

        type VotingDelegationHookParams = { account: Account };

        const { rerender } = renderHookWithProviders(
            services,
            ({ account: renderedAccount }: VotingDelegationHookParams) =>
                useSeededCardanoVotingDelegation(renderedAccount),
            { initialProps: { account } },
        );

        const { getActions, dispatch } = services.store;

        return { getActions, dispatch, rerender };
    };

    it('seeds the selection with the delegation the account already has', () => {
        const { getActions } = renderSeededHook(createCardanoAccount(CUSTOM_DREP_ID));

        expect(getActions()).toEqual([
            stakeActions.setAccountVotingDelegation({
                accountKey: ACCOUNT_KEY,
                option: { type: 'current' },
            }),
        ]);
    });

    it('defaults a Five Binaries migration to Abstain even with an existing DRep', () => {
        const account = createCardanoAccount(CUSTOM_DREP_ID);
        if (account.networkType !== 'cardano') throw new Error('Expected Cardano account');
        account.misc.staking.poolId = getIndexOrThrow(FIVE_BINARIES_POOLS, 0);
        const { getActions, dispatch, rerender } = renderSeededHook(account);

        expect(getActions()).toEqual([
            stakeActions.setAccountVotingDelegation({
                accountKey: ACCOUNT_KEY,
                option: DEFAULT_VOTING_OPTION,
            }),
        ]);

        act(() => {
            dispatch(
                stakeActions.setAccountVotingDelegation({
                    accountKey: ACCOUNT_KEY,
                    option: { type: 'current' },
                }),
            );
        });
        rerender({ account: { ...account } });
        expect(getActions()).toHaveLength(2);
    });

    it('seeds an account only once, so a later backend update cannot overwrite a user selection', () => {
        const { getActions, rerender } = renderSeededHook(createCardanoAccount(null));

        rerender({ account: createCardanoAccount(CUSTOM_DREP_ID) });

        expect(getActions()).toHaveLength(1);
    });

    it('seeds again once the selection is cleared while still mounted', () => {
        const seedCurrent = stakeActions.setAccountVotingDelegation({
            accountKey: ACCOUNT_KEY,
            option: { type: 'current' },
        });
        const { getActions, dispatch } = renderSeededHook(createCardanoAccount(CUSTOM_DREP_ID));

        act(() => {
            dispatch(stakeActions.clearAccountVotingDelegation());
        });

        expect(getActions()).toEqual([
            seedCurrent,
            stakeActions.clearAccountVotingDelegation(),
            seedCurrent,
        ]);
    });

    it('seeds again for a different account', () => {
        const { getActions, rerender } = renderSeededHook(createCardanoAccount(null));

        rerender({ account: createCardanoAccount(CUSTOM_DREP_ID, true, OTHER_ACCOUNT_KEY) });

        expect(getActions()).toEqual([
            stakeActions.setAccountVotingDelegation({
                accountKey: ACCOUNT_KEY,
                option: DEFAULT_VOTING_OPTION,
            }),
            stakeActions.setAccountVotingDelegation({
                accountKey: OTHER_ACCOUNT_KEY,
                option: { type: 'current' },
            }),
        ]);
    });
});
