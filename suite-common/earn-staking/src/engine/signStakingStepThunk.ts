import { type AnalyticsDep, events } from '@suite-common/analytics';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import {
    STAKING_SIGNING_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type SignedStakingStepDetails,
    StakingAdapterError,
    type StakingFeeLevelLabel,
    type StakingSigningDevice,
    assertSignedStakingStep,
    signedStakingStepDetailsSchema,
} from '@suite-common/earn-staking-common';
import type { QueryClientDep } from '@suite-common/react-query';
import { type RegionsRootState, selectIsRegionRestricted } from '@suite-common/regions';
import type { AcquiredDevice, TrezorDevice } from '@suite-common/suite-types';
import {
    type AccountsRootState,
    type FetchAndUpdateAccountThunkDeps,
    type FetchAndUpdateAccountThunkState,
    type TransactionsRootState,
    type WalletSettingsRootState,
    fetchAndUpdateAccountThunk,
    selectAccountByKey,
    selectAccountTransactions,
    selectAddressDisplayType,
} from '@suite-common/wallet-core';
import { AddressDisplayOptions } from '@suite-common/wallet-types';
import type { StaticSessionId } from '@trezor/connect-common';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import type { StakingDep } from '../stakingServices';
import { callStakingAdapter, warnStakingAdapterFailure } from './callStakingAdapter';
import { STAKING_ENGINE_ACTION_PREFIX } from './constants';
import { getStakingStepParams } from './getStakingStepParams';
import type { StakingEngineRejection } from './stakingEngineRejection';
import { isRegionRestrictedStakingOperation } from '../state/stakingAccessSelectors';
import { type StakingRootState, stakingActions } from '../state/stakingReducer';
import type { StakingSessionKey } from '../state/stakingSessionKey';
import {
    selectStakingSessionStep,
    selectStakingStepContext,
} from '../state/stakingSessionSelectors';
import type { StakingSigningAttempt } from '../state/stakingSessionStep';
import { type StakingStepEvent, transitionStakingStep } from '../state/stakingStepTransition';

export type StakingSignRequest = {
    sessionKey: StakingSessionKey;
    sessionId: string;
    stepId: string;
    quoteId: string;
};

type SignStakingStepParams = StakingSignRequest & {
    feeLevel: StakingFeeLevelLabel;
};

// Only the params of a Connect call reach the kit, not the device entry with its features and
// metadata.
const toStakingSigningDevice = (device: AcquiredDevice): StakingSigningDevice => ({
    path: device.path,
    instance: device.instance,
    state: device.state,
    useEmptyPassphrase: device.useEmptyPassphrase,
});

type SigningDeviceRefusal = Extract<
    StakingEngineRejection,
    'device-not-selected' | 'device-disconnected' | 'device-mismatch'
>;
type SigningRefusal = SigningDeviceRefusal | 'operation-not-available';

type GetSigningDeviceParams = {
    device: TrezorDevice | undefined;
    accountDeviceState: StaticSessionId;
};

type GetSigningDeviceResult =
    | { success: true; device: StakingSigningDevice }
    | { success: false; rejection: SigningDeviceRefusal };

const getSigningDevice = ({
    device,
    accountDeviceState,
}: GetSigningDeviceParams): GetSigningDeviceResult => {
    if (device?.type !== 'acquired') {
        return { success: false, rejection: 'device-not-selected' };
    }

    if (!device.connected || !device.available) {
        return { success: false, rejection: 'device-disconnected' };
    }

    if (device.state?.staticSessionId !== accountDeviceState) {
        return { success: false, rejection: 'device-mismatch' };
    }

    return { success: true, device: toStakingSigningDevice(device) };
};

// A refusal the engine raises from inside the kit's device call; it carries the
// rejection the thunk settles with, past the kit, which lets any error through.
class StakingSigningRefusal extends Error {
    readonly refusal: SigningRefusal;

    constructor(refusal: SigningRefusal) {
        super(refusal);
        this.name = 'StakingSigningRefusal';
        this.refusal = refusal;
    }
}

export type SignStakingStepThunkState = StakingRootState &
    RegionsRootState &
    AccountsRootState &
    TransactionsRootState &
    DeviceRootState &
    WalletSettingsRootState &
    FetchAndUpdateAccountThunkState;

export type SignStakingStepThunkDeps = WithServices<StakingDep & AnalyticsDep & QueryClientDep> &
    FetchAndUpdateAccountThunkDeps;

export const signStakingStepThunk = createThunk<
    SignedStakingStep,
    SignStakingStepParams,
    {
        state: SignStakingStepThunkState;
        extra: SignStakingStepThunkDeps;
        rejectValue: StakingEngineRejection;
        fulfilledMeta: { attempt: StakingSigningAttempt };
    }
>(
    `${STAKING_ENGINE_ACTION_PREFIX}/signStakingStep`,
    async (
        { sessionKey, feeLevel, sessionId, stepId, quoteId },
        { dispatch, getState, extra, rejectWithValue, fulfillWithValue, requestId: attemptId },
    ) => {
        const stepContext = selectStakingStepContext(getState(), sessionKey);

        if (!stepContext.success) {
            return rejectWithValue(stepContext.rejection);
        }

        const { session, step, account } = stepContext.context;

        if (session.id !== sessionId) {
            return rejectWithValue('session-replaced');
        }

        if (step.id !== stepId || (step.status === 'composed' && step.quoteId !== quoteId)) {
            return rejectWithValue('attempt-superseded');
        }

        const signingDevice = getSigningDevice({
            device: selectSelectedDevice(getState()),
            accountDeviceState: account.deviceState,
        });

        if (!signingDevice.success) {
            return rejectWithValue(signingDevice.rejection);
        }

        const adapter = extra.services.staking.stakingProductRepository.get(session.plan.productId);

        const signingEvent: StakingStepEvent = {
            type: 'signing',
            attemptId,
            feeLevel,
            signingStartedAt: Date.now(),
        };

        const signingStep = transitionStakingStep(step, signingEvent);

        if (signingStep?.status !== 'signing') {
            return rejectWithValue('step-not-ready');
        }

        const attempt = { sessionKey, stepId: step.id, attemptId };

        const isAttemptSigning = () => {
            const current = selectStakingSessionStep(getState(), session, step.id);

            return current?.status === 'signing' && current.attemptId === attemptId;
        };

        // The validity window runs from when the signing started, so the backend work and the wait
        // for the device slot spend it too.
        const isAttemptExpired = () =>
            signingStep.expiresAt !== null && Date.now() >= signingStep.expiresAt;

        const reportSigningCancelled = () =>
            extra.services.analytics.report({
                type: events.transactionCancelEvent.name,
                payload: { txType: 'stake', networkSymbol: account.symbol, stage: 'signing' },
            });

        dispatch(
            stakingActions.stepSigning({
                ...attempt,
                feeLevel: signingEvent.feeLevel,
                signingStartedAt: signingEvent.signingStartedAt,
            }),
        );

        if (!isAttemptSigning()) {
            return rejectWithValue('step-not-ready');
        }

        const stepParams = getStakingStepParams({
            state: getState(),
            context: stepContext.context,
            queryClient: extra.services.queryClient,
        });

        if (stepParams === null) {
            dispatch(stakingActions.stepCancelled(attempt));

            return rejectWithValue('account-not-found');
        }

        const reportDetails = (details: SignedStakingStepDetails) => {
            const parsed = signedStakingStepDetailsSchema.safeParse(details);

            if (parsed.success && isAttemptSigning()) {
                dispatch(stakingActions.stepSigningDetails({ ...attempt, details: parsed.data }));
            }
        };

        const getAccount = () => selectAccountByKey(getState(), session.accountKey) ?? account;
        const getTransactions = () => selectAccountTransactions(getState(), session.accountKey);

        // The kit's backend work runs before this, outside the device slot. On mobile the slot may
        // open after another device call, by when the device may have been acquired again or the
        // user may have cancelled: both are read once it opens.
        const runOnDevice: SignStepParams['runOnDevice'] = call =>
            extra.services.staking.deviceAccess.run(attemptId, callId => {
                if (!isAttemptSigning()) {
                    throw new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled);
                }

                if (isAttemptExpired()) {
                    throw new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired);
                }

                // A Tron stake plan can include a separate vote after the freeze.
                const operation = step.kind === 'vote' ? 'vote' : session.plan.operation;

                if (
                    selectIsRegionRestricted(getState()) &&
                    isRegionRestrictedStakingOperation(adapter.descriptor.networkType, operation)
                ) {
                    throw new StakingSigningRefusal('operation-not-available');
                }

                const currentDevice = getSigningDevice({
                    device: selectSelectedDevice(getState()),
                    accountDeviceState: account.deviceState,
                });

                if (!currentDevice.success) {
                    throw new StakingSigningRefusal(currentDevice.rejection);
                }

                const currentAccount = selectAccountByKey(getState(), account.key);
                const level = signingStep.composed.feeLevels[feeLevel];

                if (
                    currentAccount !== null &&
                    level?.type === 'final' &&
                    new BigNumber(level.totalSpent).gt(currentAccount.availableBalance)
                ) {
                    throw new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.insufficientBalance, {
                        isAccountStale: true,
                    });
                }

                return call({
                    device: currentDevice.device,
                    chunkify:
                        selectAddressDisplayType(getState()) === AddressDisplayOptions.CHUNKED,
                    callId,
                });
            });

        const signed = await callStakingAdapter(() =>
            adapter.signStep({
                ...stepParams,
                composedStep: signingStep.composed,
                feeLevel,
                reportDetails,
                getAccount,
                getTransactions,
                runOnDevice,
            }),
        );

        if (!signed.success) {
            if (signed.error instanceof StakingSigningRefusal) {
                dispatch(stakingActions.stepCancelled(attempt));

                return rejectWithValue(signed.error.refusal);
            }

            if (signed.code === STAKING_SIGNING_ERROR_CODES.cancelled) {
                dispatch(stakingActions.stepCancelled(attempt));

                reportSigningCancelled();

                return rejectWithValue('cancelled');
            }

            if (signed.code === STAKING_SIGNING_ERROR_CODES.expired) {
                dispatch(stakingActions.stepExpired(attempt));

                return rejectWithValue('step-expired');
            }

            warnStakingAdapterFailure(`step ${step.id} sign`, signed);

            dispatch(
                stakingActions.stepSignFailed({
                    ...attempt,
                    code: signed.code,
                    isAccountStale: signed.isAccountStale,
                }),
            );

            if (signed.isAccountStale) {
                void dispatch(
                    fetchAndUpdateAccountThunk({ accountKey: account.key, forceFullRefresh: true }),
                );
            }

            return rejectWithValue('adapter-failed');
        }

        if (!isAttemptSigning()) {
            reportSigningCancelled();

            return rejectWithValue('cancelled');
        }

        // Approved on the device after the window closed: the signature is not kept.
        if (isAttemptExpired()) {
            dispatch(stakingActions.stepExpired(attempt));

            return rejectWithValue('step-expired');
        }

        assertSignedStakingStep(signed.payload);

        dispatch(stakingActions.stepSigned({ ...attempt, signed: signed.payload }));

        return fulfillWithValue(signed.payload, {
            attempt: { sessionId: session.id, stepId: step.id, attemptId },
        });
    },
);
