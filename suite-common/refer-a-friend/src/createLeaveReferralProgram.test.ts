import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { createMockDeps } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { err, ok } from '@trezor/type-utils';

import {
    type LeaveReferralProgramDeps,
    createLeaveReferralProgram,
} from './createLeaveReferralProgram';
import { referAFriendActions } from './referAFriendSlice';
import { mockReferralKey, mockReferralWallet } from '../mocks/mockReferralWallet';

const setup = () => {
    const wallet = mockReferralWallet();
    const { dispatch, actions } = createMockDispatch({ getState: () => ({}) });
    const analytics = mockAnalytics<AnalyticsSharedEvents>();
    const deps = createMockDeps<Omit<LeaveReferralProgramDeps, 'dispatch' | 'analytics'>>({
        getReferralStandardWallet: () => wallet,
        obtainReferralKey: () => Promise.resolve(ok(mockReferralKey)),
        referralApiFetch: () => Promise.resolve(ok(undefined)),
        removeReferralKeyFromSession: () => {},
    });

    return {
        deps,
        actions,
        wallet,
        analytics,
        leaveReferralProgram: createLeaveReferralProgram({ ...deps, dispatch, analytics }),
    };
};

describe('leaveReferralProgram', () => {
    it('removes the wallet and session key after leaving', async () => {
        const { leaveReferralProgram, actions, wallet, deps, analytics } = setup();

        expect(await leaveReferralProgram({ deviceId: wallet.device.id })).toEqual(ok(undefined));
        expect(deps.referralApiFetch).toHaveBeenCalledWith({
            method: 'POST',
            endpoint: 'v1/account/leave',
            referralKey: mockReferralKey,
        });
        expect(actions).toEqual([
            referAFriendActions.pendingActionStarted({
                walletDescriptor: wallet.walletDescriptor,
                pendingAction: 'leave',
            }),
            referAFriendActions.pendingActionFinished({
                walletDescriptor: wallet.walletDescriptor,
            }),
            referAFriendActions.removeReferralWallet({ walletDescriptor: wallet.walletDescriptor }),
        ]);
        expect(deps.removeReferralKeyFromSession).toHaveBeenCalledWith(wallet.walletDescriptor);
        expect(analytics.report).toHaveBeenCalledWith(
            expect.objectContaining({ payload: { action: 'leave' } }),
        );
    });

    it('finishes without requesting leave when the key is unavailable', async () => {
        const { leaveReferralProgram, actions, wallet, deps } = setup();
        const failed = err({ message: 'Device not connected' });
        deps.obtainReferralKey.mockResolvedValue(failed);

        expect(await leaveReferralProgram({ deviceId: wallet.device.id })).toEqual(failed);
        expect(deps.referralApiFetch).not.toHaveBeenCalled();
        expect(actions).toContainEqual(
            referAFriendActions.pendingActionFinished({
                walletDescriptor: wallet.walletDescriptor,
            }),
        );
    });

    it('keeps the wallet and key when leaving fails', async () => {
        const { leaveReferralProgram, actions, wallet, deps, analytics } = setup();
        const failed = err({ message: 'Unavailable' });
        deps.referralApiFetch.mockResolvedValue(failed);

        expect(await leaveReferralProgram({ deviceId: wallet.device.id })).toEqual(failed);
        expect(actions).toContainEqual(
            referAFriendActions.pendingActionFinished({
                walletDescriptor: wallet.walletDescriptor,
            }),
        );
        expect(actions).not.toContainEqual(
            referAFriendActions.removeReferralWallet({ walletDescriptor: wallet.walletDescriptor }),
        );
        expect(deps.removeReferralKeyFromSession).not.toHaveBeenCalled();
        expect(analytics.report).not.toHaveBeenCalled();
    });
});
