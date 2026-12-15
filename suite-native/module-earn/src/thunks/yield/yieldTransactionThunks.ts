import { events } from '@suite-common/analytics';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectDeviceKeyByStaticSessionId,
} from '@suite-common/device';
import { buildStablecoinYieldTransactionReview } from '@suite-common/earn-stablecoin';
import {
    type MevProtectionRootState,
    selectIsMevProtectionFeatureEnabled,
} from '@suite-common/mev';
import {
    type SynchronizeSentTransactionThunkDeps,
    type SynchronizeSentTransactionThunkState,
    type WalletSettingsRootState,
    type YieldFlowDisplayToken,
    type YieldFlowResolvedData,
    type YieldPositionAction,
    type YieldRootState,
    isEarnSigningCancelled,
    isYieldSupported,
    isYieldTxReviewForFlow,
    selectAddressDisplayType,
    selectIsMevProtectionEnabled,
    selectYieldSession,
    selectYieldTxReview,
    synchronizeSentTransactionThunk,
    transactionsActions,
    yieldActions,
} from '@suite-common/wallet-core';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { EARN_MODULE_PREFIX } from '../../constants';
import {
    pushYieldTransaction,
    signYieldTransactionOnDevice,
} from '../../utils/earn/deviceTransactionUtils';
import { reportTransactionCreated } from '../../utils/earn/earnAnalyticsUtils';

const YIELD_TRANSACTION_THUNK_PREFIX = `${EARN_MODULE_PREFIX}/yield-transaction`;

type YieldActionReviewThunkPayload = {
    flowData: YieldFlowResolvedData;
    flowKey: string;
    reviewToken?: YieldFlowDisplayToken;
} & YieldPositionAction;

type YieldSignTransactionError = {
    error: 'sign-transaction-failed';
    errorCode?: string;
    message?: string;
};

export type YieldPushTransactionError = {
    error: 'push-transaction-failed' | 'push-transaction-pending-conflict';
    message?: string;
};

export const getPushErrorType = (message: string): YieldPushTransactionError['error'] =>
    message.includes('could not replace existing tx')
        ? 'push-transaction-pending-conflict'
        : 'push-transaction-failed';

export type SignYieldActionReviewThunkState = DeviceRootState &
    YieldRootState &
    WalletSettingsRootState;

type SignYieldActionReviewThunkDeps = WithServices<NativeAnalyticsDep>;

export const signYieldActionReviewThunk = createThunk<
    { serializedTx: string },
    YieldActionReviewThunkPayload,
    {
        rejectValue: YieldSignTransactionError;
        state: SignYieldActionReviewThunkState;
        extra: SignYieldActionReviewThunkDeps;
    }
>(
    `${YIELD_TRANSACTION_THUNK_PREFIX}/signActionReview`,
    async (payload, { dispatch, getState, rejectWithValue, extra }) => {
        const { flowData, flowKey, flowType, reviewToken } = payload;
        const withdrawOperation = payload.flowType === 'withdraw' ? payload.operation : undefined;
        const transactionType = withdrawOperation ?? flowType;
        const session = selectYieldSession(getState(), flowType, flowKey);
        const {
            action: { review },
        } = session;
        const device = selectDeviceByKey(
            getState(),
            selectDeviceKeyByStaticSessionId(getState(), flowData.account.deviceState),
        );

        if (
            review?.type !== transactionType ||
            !device ||
            flowData.account.networkType !== 'ethereum'
        ) {
            return rejectWithValue({
                error: 'sign-transaction-failed',
                message: 'Invalid input data.',
            });
        }

        if (!isYieldSupported(device, { flowType, vaultToken: flowData.token })) {
            return rejectWithValue({
                error: 'sign-transaction-failed',
                message: 'Firmware does not support this yield action.',
            });
        }

        let transactionReview: ReturnType<typeof buildStablecoinYieldTransactionReview>;

        try {
            transactionReview = buildStablecoinYieldTransactionReview({
                amount: review.amount,
                selectedFee: null,
                symbol: flowData.account.symbol,
                token: reviewToken ?? flowData.token,
                unsignedTransaction: review.unsignedTransaction,
            });
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Unsupported yield transaction payload.';

            return rejectWithValue({
                error: 'sign-transaction-failed',
                message,
            });
        }

        const { formState, precomposedTransaction, transactionForSigning } = transactionReview;
        const addressDisplayType = selectAddressDisplayType(getState());

        dispatch(
            yieldActions.storePrecomposedTransaction({
                precomposedTx: precomposedTransaction,
                precomposedForm: formState,
                accountKey: flowData.account.key,
                flowKey,
                flowType,
                withdrawOperation,
            }),
        );

        const signingResponse = await signYieldTransactionOnDevice({
            device,
            path: flowData.account.path,
            transaction: transactionForSigning,
            addressDisplayType,
        });

        if (!signingResponse.success) {
            if (isEarnSigningCancelled(signingResponse.error)) {
                extra.services.analytics.report({
                    type: events.transactionCancelEvent.name,
                    payload: {
                        txType: 'yield',
                        networkSymbol: flowData.account.symbol,
                        stage: 'signing',
                    },
                });
            }

            return rejectWithValue({
                error: 'sign-transaction-failed',
                errorCode: signingResponse.error.code,
                message: signingResponse.error.message,
            });
        }

        const currentTxReview = selectYieldTxReview(getState());

        if (
            !isYieldTxReviewForFlow(currentTxReview, {
                accountKey: flowData.account.key,
                flowKey,
                flowType,
                withdrawOperation,
            }) ||
            currentTxReview.precomposedForm !== formState ||
            currentTxReview.precomposedTx !== precomposedTransaction
        ) {
            return rejectWithValue({
                error: 'sign-transaction-failed',
                message: 'tx-cancelled',
            });
        }

        dispatch(
            yieldActions.storeSignedTransaction({
                serializedTx: {
                    tx: signingResponse.payload.serializedTx,
                    symbol: flowData.account.symbol,
                },
            }),
        );

        return { serializedTx: signingResponse.payload.serializedTx };
    },
);

export type PushYieldActionReviewThunkState = MevProtectionRootState &
    YieldRootState &
    SynchronizeSentTransactionThunkState &
    WalletSettingsRootState;

export type PushYieldActionReviewThunkDeps = SynchronizeSentTransactionThunkDeps &
    WithServices<NativeAnalyticsDep>;

export const pushYieldActionReviewThunk = createThunk<
    { txid: string },
    YieldActionReviewThunkPayload,
    {
        rejectValue: YieldPushTransactionError;
        state: PushYieldActionReviewThunkState;
        extra: PushYieldActionReviewThunkDeps;
    }
>(
    `${YIELD_TRANSACTION_THUNK_PREFIX}/pushActionReview`,
    async (payload, { dispatch, getState, rejectWithValue, extra }) => {
        const { flowData, flowKey, flowType } = payload;
        const withdrawOperation = payload.flowType === 'withdraw' ? payload.operation : undefined;
        const transactionType = withdrawOperation ?? flowType;
        const session = selectYieldSession(getState(), flowType, flowKey);
        const txReview = selectYieldTxReview(getState());
        const { precomposedForm, precomposedTx, serializedTx } = txReview;
        const {
            action: { review },
        } = session;

        if (
            review?.type !== transactionType ||
            !isYieldTxReviewForFlow(txReview, {
                accountKey: flowData.account.key,
                flowKey,
                flowType,
                withdrawOperation,
            }) ||
            !serializedTx ||
            !precomposedForm ||
            !precomposedTx
        ) {
            return rejectWithValue({
                error: 'push-transaction-failed',
                message: 'Transaction not found.',
            });
        }

        reportTransactionCreated({
            analytics: extra.services.analytics,
            symbol: flowData.account.symbol,
            precomposedTransaction: precomposedTx,
            formState: precomposedForm,
            txType: 'yield',
        });

        const pushResponse = await pushYieldTransaction({
            tx: serializedTx.tx,
            account: flowData.account,
            isMevProtectionEnabled:
                selectIsMevProtectionEnabled(getState()) &&
                selectIsMevProtectionFeatureEnabled(getState()),
        });

        dispatch(yieldActions.discardTransaction());

        dispatch(
            transactionsActions.transactionBroadcastStatus({
                account: flowData.account,
                flow: `yield-${transactionType}`,
                ...(pushResponse.success
                    ? ({ status: 'success', txid: pushResponse.payload.txid } as const)
                    : ({ status: 'error' } as const)),
            }),
        );

        if (!pushResponse.success) {
            return rejectWithValue({
                error: getPushErrorType(pushResponse.error.message),
                message: pushResponse.error.message,
            });
        }

        dispatch(
            synchronizeSentTransactionThunk({
                selectedAccount: flowData.account,
                precomposedTransaction: precomposedTx,
                precomposedForm,
                txid: pushResponse.payload.txid,
            }),
        );

        dispatch(
            yieldActions.setPendingTx({
                flowType,
                flowKey,
                tx: {
                    type: transactionType,
                    txid: pushResponse.payload.txid,
                    amount: review.amount,
                    fee: precomposedTx.fee,
                    submittedAt: Date.now(),
                },
                receiptAmount: review.receiptAmount,
            }),
        );

        return { txid: pushResponse.payload.txid };
    },
);
