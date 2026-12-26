import { createMockDeps } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { ok } from '@trezor/type-utils';

import { type DeriveReferralKeyDeps, createDeriveReferralKey } from './createDeriveReferralKey';
import { referAFriendActions } from './referAFriendSlice';
import { mockReferralKey, mockReferralWallet } from '../mocks/mockReferralWallet';

const setup = () => {
    const wallet = mockReferralWallet();
    const { dispatch, actions } = createMockDispatch({ getState: () => ({}) });

    const deps = createMockDeps<Omit<DeriveReferralKeyDeps, 'dispatch'>>({
        getReferralStandardWallet: () => wallet,
        obtainReferralKey: () => Promise.resolve(ok(mockReferralKey)),
        syncReferralAccount: () => Promise.resolve(ok(undefined)),
    });

    return {
        deps,
        actions,
        wallet,
        deriveReferralKey: createDeriveReferralKey({ ...deps, dispatch }),
    };
};

describe('deriveReferralKey', () => {
    it('refreshes the account without joining', async () => {
        const { deriveReferralKey, deps, wallet } = setup();

        expect(await deriveReferralKey({ deviceId: wallet.device.id })).toEqual(ok(undefined));
        expect(deps.obtainReferralKey).toHaveBeenCalledWith(wallet);
        expect(deps.syncReferralAccount).toHaveBeenCalledWith({
            mode: 'refresh',
            walletDescriptor: wallet.walletDescriptor,
            referralKey: mockReferralKey,
        });
    });

    it('finishes the pending action if key retrieval rejects', async () => {
        const { deriveReferralKey, deps, wallet, actions } = setup();
        deps.obtainReferralKey.mockRejectedValue(new Error('Unexpected failure'));

        await expect(deriveReferralKey({ deviceId: wallet.device.id })).rejects.toThrow(
            'Unexpected failure',
        );
        expect(actions).toContainEqual(
            referAFriendActions.pendingActionFinished({
                walletDescriptor: wallet.walletDescriptor,
            }),
        );
        expect(deps.syncReferralAccount).not.toHaveBeenCalled();
    });
});
