import { createMockDeps } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { ok } from '@trezor/type-utils';

import {
    type FetchReferralAccountDeps,
    createFetchReferralAccount,
} from './createFetchReferralAccount';
import { referAFriendActions } from './referAFriendSlice';
import { mockReferralKey, mockReferralWallet } from '../mocks/mockReferralWallet';

const setup = () => {
    const wallet = mockReferralWallet();
    const { dispatch, actions } = createMockDispatch({ getState: () => ({}) });

    const deps = createMockDeps<Omit<FetchReferralAccountDeps, 'dispatch'>>({
        getLinkedWalletDescriptor: () => wallet.walletDescriptor,
        loadReferralKey: () => Promise.resolve(mockReferralKey),
        syncReferralAccount: () => Promise.resolve(ok(undefined)),
    });

    return {
        deps,
        actions,
        wallet,
        fetchReferralAccount: createFetchReferralAccount({ ...deps, dispatch }),
    };
};

describe('fetchReferralAccount', () => {
    it('skips wallets without a link', async () => {
        const { fetchReferralAccount, deps, actions } = setup();
        deps.getLinkedWalletDescriptor.mockReturnValue(null);

        await fetchReferralAccount({ deviceId: 'device-id' });

        expect(actions).toEqual([]);
        expect(deps.loadReferralKey).not.toHaveBeenCalled();
    });

    it('marks a missing key without syncing', async () => {
        const { fetchReferralAccount, deps, actions, wallet } = setup();
        deps.loadReferralKey.mockResolvedValue(null);

        await fetchReferralAccount({ deviceId: wallet.device.id });

        expect(actions).toContainEqual(
            referAFriendActions.accountKeyMissing({ walletDescriptor: wallet.walletDescriptor }),
        );
        expect(deps.syncReferralAccount).not.toHaveBeenCalled();
    });

    it('refreshes a linked wallet using the stored key', async () => {
        const { fetchReferralAccount, deps, wallet } = setup();

        await fetchReferralAccount({ deviceId: wallet.device.id });

        expect(deps.syncReferralAccount).toHaveBeenCalledWith({
            mode: 'refresh',
            walletDescriptor: wallet.walletDescriptor,
            referralKey: mockReferralKey,
        });
    });
});
