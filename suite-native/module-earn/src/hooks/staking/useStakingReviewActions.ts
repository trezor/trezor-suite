import { useCallback, useRef } from 'react';

import {
    type StakingEngineRejection,
    type StakingStepError,
    broadcastStakingStepThunk,
    cancelStakingStepThunk,
    discardStakingSessionThunk,
    expireStakingStepThunk,
    getStakingCurrentStep,
    isStakingReviewStep,
    signStakingStepThunk,
} from '@suite-common/earn-staking';
import {
    selectAccountNetworkSymbol,
    selectFormDraft,
    syncAccountsWithBlockchainThunk,
} from '@suite-common/wallet-core';
import { type AccountKey, type FormState } from '@suite-common/wallet-types';
import { getFormDraftKey } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

import { type EarnFormDraftPrefix } from '../../types';
import { getStakingFeeLevel } from '../../utils/staking/stakingFeeChoice';
import { selectStakingFlowSession } from '../../utils/staking/stakingFlow';

export type StakingSigningOutcome =
    | { isSigned: true }
    | {
          isSigned: false;
          rejection: StakingEngineRejection;
          stepError: StakingStepError | null;
          /** The review gave this signing up itself, by leaving or by signing anew. */
          isCancelRequested: boolean;
      };

export type StakingSendingOutcome =
    { isSent: true; txid: string } | { isSent: false; rejection: StakingEngineRejection };

type Signing = { isCancelRequested: boolean };

type UseStakingReviewActionsParams = {
    accountKey: AccountKey;
    stakeType: EarnFormDraftPrefix;
};

/**
 * What a review asks of the engine for the session its form prepared. Every call reads the
 * session as it stands then, so a review that was remounted, or that signs again after an
 * expiry, acts on the step the session holds and not on one it remembers.
 */
export const useStakingReviewActions = ({
    accountKey,
    stakeType,
}: UseStakingReviewActionsParams) => {
    const { dispatch, getState } = useServices(injectDispatch, injectGetState);
    const signingRef = useRef<Signing | null>(null);

    const getCurrent = useCallback(() => {
        const session = selectStakingFlowSession(getState(), accountKey, stakeType);

        return session === null ? null : { session, step: getStakingCurrentStep(session) };
    }, [getState, accountKey, stakeType]);

    const sign = useCallback(async (): Promise<StakingSigningOutcome> => {
        const current = getCurrent();
        const signing: Signing = { isCancelRequested: false };

        if (current?.step?.status !== 'composed') {
            return { isSigned: false, rejection: 'step-not-ready', stepError: null, ...signing };
        }

        const { session, step } = current;
        const feeDraft = selectFormDraft<FormState>(
            getState(),
            getFormDraftKey(stakeType, accountKey),
        );

        signingRef.current = signing;

        const result = await dispatch(
            signStakingStepThunk({
                sessionKey: session.key,
                sessionId: session.id,
                stepId: step.id,
                quoteId: step.quoteId,
                feeLevel: getStakingFeeLevel(feeDraft),
            }),
        );

        if (signStakingStepThunk.fulfilled.match(result)) return { isSigned: true };

        const rejection = signStakingStepThunk.rejected.match(result) ? result.payload : undefined;

        return {
            isSigned: false,
            rejection: rejection ?? 'adapter-failed',
            stepError: getCurrent()?.step?.error ?? null,
            ...signing,
        };
    }, [dispatch, getState, getCurrent, accountKey, stakeType]);

    // An expired signature is expired, which the engine refuses for one still valid; that one
    // and a signing still on the device are cancelled.
    const giveUpSigning = useCallback(async () => {
        const current = getCurrent();
        const step = current?.step ?? null;

        if (current === null || step === null || !isStakingReviewStep(step)) return;

        const { session } = current;

        const reviewed = {
            sessionKey: session.key,
            attempt: { sessionId: session.id, stepId: step.id, attemptId: step.attemptId },
        };

        if (signingRef.current !== null) {
            signingRef.current.isCancelRequested = true;
        }

        if (step.status === 'signed') {
            const expired = await dispatch(expireStakingStepThunk(reviewed));

            if (expireStakingStepThunk.fulfilled.match(expired)) return;
        }

        await dispatch(cancelStakingStepThunk(reviewed));
    }, [dispatch, getCurrent]);

    const send = useCallback(async (): Promise<StakingSendingOutcome> => {
        const current = getCurrent();

        if (current?.step?.status !== 'signed')
            return { isSent: false, rejection: 'step-not-ready' };

        const { session, step } = current;

        const result = await dispatch(
            broadcastStakingStepThunk({
                sessionKey: session.key,
                attempt: { sessionId: session.id, stepId: step.id, attemptId: step.attemptId },
            }),
        );

        if (!broadcastStakingStepThunk.fulfilled.match(result)) {
            return { isSent: false, rejection: result.payload ?? 'adapter-failed' };
        }

        // The engine refreshed the one account; the periodic sync of the network, which carries
        // the transaction from pending to confirmed, starts over from here.
        const networkSymbol = selectAccountNetworkSymbol(getState(), accountKey);

        if (networkSymbol !== null) {
            void dispatch(syncAccountsWithBlockchainThunk({ symbol: networkSymbol }));
        }

        return { isSent: true, txid: result.payload.txid };
    }, [dispatch, getState, getCurrent, accountKey]);

    const discard = useCallback(() => {
        const session = getCurrent()?.session;

        if (session === undefined) return;

        void dispatch(
            discardStakingSessionThunk({ sessionKey: session.key, sessionId: session.id }),
        );
    }, [dispatch, getCurrent]);

    return { sign, giveUpSigning, send, discard };
};
