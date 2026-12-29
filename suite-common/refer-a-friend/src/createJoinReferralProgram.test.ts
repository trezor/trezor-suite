import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { createMockDeps } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { err, ok } from '@trezor/type-utils';

import {
    type JoinReferralProgramDeps,
    createJoinReferralProgram,
} from './createJoinReferralProgram';
import { referAFriendActions } from './referAFriendSlice';
import { mockReferralKey, mockReferralWallet } from '../mocks/mockReferralWallet';

const setup = () => {
    const wallet = mockReferralWallet();
    const { dispatch, actions } = createMockDispatch({ getState: () => ({}) });
    const analytics = mockAnalytics<AnalyticsSharedEvents>();
    const deps = createMockDeps<Omit<JoinReferralProgramDeps, 'dispatch' | 'analytics'>>({
        getReferralStandardWallet: () => wallet,
        obtainReferralKey: () => Promise.resolve(ok(mockReferralKey)),
        syncReferralAccount: () => Promise.resolve(ok(undefined)),
    });

    return {
        deps,
        actions,
        wallet,
        analytics,
        joinReferralProgram: createJoinReferralProgram({ ...deps, dispatch, analytics }),
    };
};

describe('joinReferralProgram', () => {
    it('reports device cancellation and finishes the pending join without syncing', async () => {
        const { joinReferralProgram, deps, wallet, actions, analytics } = setup();
        const cancelled = err({ message: 'Cancelled', code: 'Failure_ActionCancelled' });
        deps.obtainReferralKey.mockResolvedValue(cancelled);

        expect(await joinReferralProgram({ deviceId: wallet.device.id })).toEqual(cancelled);
        expect(analytics.report).toHaveBeenCalledWith(
            expect.objectContaining({ payload: { action: 'cancel-join' } }),
        );
        expect(deps.syncReferralAccount).not.toHaveBeenCalled();
        expect(actions).toContainEqual(
            referAFriendActions.pendingActionFinished({
                walletDescriptor: wallet.walletDescriptor,
            }),
        );
    });

    it('reports joining when the link becomes available even if sync later fails', async () => {
        const { joinReferralProgram, deps, wallet, analytics, actions } = setup();
        const failed = err({ message: 'Unavailable' });
        deps.syncReferralAccount.mockImplementation(params => {
            expect(analytics.report).not.toHaveBeenCalled();
            if (params.mode === 'join') params.onReferralLinkAvailable();

            return Promise.resolve(failed);
        });

        expect(await joinReferralProgram({ deviceId: wallet.device.id })).toEqual(failed);
        expect(actions).toContainEqual(
            referAFriendActions.pendingActionFinished({
                walletDescriptor: wallet.walletDescriptor,
            }),
        );
        expect(analytics.report).toHaveBeenCalledWith(
            expect.objectContaining({ payload: { action: 'join' } }),
        );
    });
});
