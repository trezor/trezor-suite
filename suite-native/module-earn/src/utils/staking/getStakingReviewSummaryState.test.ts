import { type StakingReview } from '@suite-common/earn-staking';
import { mockStakingSession, mockStakingSigningStep } from '@suite-common/earn-staking/mocks';
import { mockSignedStakingStep } from '@suite-common/earn-staking-common/mocks';
import { mockDeviceFeatures, mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getStakingReviewSummaryState } from './getStakingReviewSummaryState';

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
// A firmware that confirms an Ethereum staking intent on one screen, then shows its summary.
const device = mockSuiteDevice({
    features: mockDeviceFeatures({ major_version: 2, minor_version: 8, patch_version: 0 }),
});

const signingStep = mockStakingSigningStep();
const session = mockStakingSession({ accountKey: account.key, steps: [signingStep] });
const signingReview: StakingReview = { session, step: signingStep };

const getState = (buttonRequestsCount: number, review: StakingReview | null = signingReview) =>
    getStakingReviewSummaryState({ review, account, device, buttonRequestsCount });

describe('getStakingReviewSummaryState', () => {
    it('is not reached before the signing starts', () => {
        expect(getState(0, null)).toBeUndefined();
    });

    it('is not reached while the device shows the staking intent', () => {
        expect(getState(0)).toBeUndefined();
        expect(getState(1)).toBeUndefined();
    });

    it('is active once the device moved on to its summary', () => {
        expect(getState(2)).toBe('active');
    });

    it('is confirmed once the step is signed', () => {
        const signedReview: StakingReview = {
            session,
            step: { ...signingStep, status: 'signed', signed: mockSignedStakingStep() },
        };

        expect(getState(0, signedReview)).toBe('success');
    });

    it('is not reached without a device to review on', () => {
        expect(
            getStakingReviewSummaryState({
                review: signingReview,
                account,
                device: undefined,
                buttonRequestsCount: 2,
            }),
        ).toBeUndefined();
    });
});
