import { getMerklUsersRewards } from '@suite-common/earn-stablecoin-api';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { act, renderHookWithStoreProvider, waitFor } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useYieldClaimRewards } from './useYieldClaimRewards';

jest.mock('@suite-common/earn-stablecoin-api/src/services/merkl', () => ({
    getMerklUsersRewards: jest.fn(),
}));

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth'), empty: false });
const reward = {
    root: '0x01',
    proofs: [],
    token: {
        address: '0x58D97B57BB95320F9a05dC918Aef65434969c2B2',
        chainId: 1,
        symbol: 'TKN',
        decimals: 18,
    },
    amount: '100',
    claimable: '100',
    claimed: '0',
    pending: '0',
};

const rewardsResponse = [
    {
        address: account.descriptor,
        chainId: 1,
        rewards: [reward],
        totalClaimable: '100',
    },
];

describe('useYieldClaimRewards', () => {
    it.each([false, true])(
        'distinguishes a failed lookup from a successful retry (has rewards: %s)',
        async hasRewards => {
            jest.mocked(getMerklUsersRewards)
                .mockRejectedValueOnce(new Error('Service unavailable'))
                .mockResolvedValueOnce(hasRewards ? rewardsResponse : []);

            const { result } = await renderHookWithStoreProvider(() =>
                useYieldClaimRewards({ account }),
            );

            await waitFor(() => expect(result.current.isClaimRewardsLoadingError).toBe(true));
            expect(result.current.accountRewards).toBeNull();

            await act(async () => {
                await result.current.refetchClaimRewards();
            });

            await waitFor(() => expect(result.current.isClaimRewardsLoadingError).toBe(false));
            expect(result.current.isClaimRewardsLoading).toBe(false);
            expect(result.current.accountRewards?.rewards.length ?? 0).toBe(hasRewards ? 1 : 0);
        },
    );

    it('keeps loaded rewards when a later refetch fails', async () => {
        jest.mocked(getMerklUsersRewards)
            .mockResolvedValueOnce(rewardsResponse)
            .mockRejectedValueOnce(new Error('Service unavailable'));

        const { result } = await renderHookWithStoreProvider(() =>
            useYieldClaimRewards({ account }),
        );

        await waitFor(() => expect(result.current.accountRewards?.rewards).toHaveLength(1));

        const refetched = await act(() => result.current.refetchClaimRewards());
        await act(() => new Promise(resolve => setTimeout(resolve, 0)));

        expect(refetched.isError).toBe(true);
        expect(result.current.isClaimRewardsLoadingError).toBe(false);
        expect(result.current.accountRewards?.rewards).toHaveLength(1);
    });
});
