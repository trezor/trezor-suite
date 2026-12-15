import { type DesktopAnalyticsDep } from '@suite/analytics';
import { events } from '@suite-common/analytics';
import { selectDeviceByKey, selectSelectedDeviceKey } from '@suite-common/device';
import {
    type ComposeYieldWithdrawTransactionThunkState,
    YIELD_PREFIX,
    type YieldFlowResolvedData,
    type YieldWithdrawOperation,
    composeYieldWithdrawTransactionThunk,
    getConvertedOutputTokenBalanceToInputTokenAmount,
    isYieldWithdrawFeeError,
    notifyEarnTransactionBroadcastThunk,
    transactionsActions,
    yieldActions,
} from '@suite-common/wallet-core';
import { createThunk } from '@trezor/redux-utils';

import {
    type SendEarnTransactionDeps,
    type SendEarnTransactionState,
    isEarnBroadcastError,
    openEarnTransactionSimulationThunk,
    sendEarnTransaction,
} from '../earnTransaction';
import { getYieldSubmitErrorAnalyticsMessage, showYieldSubmitErrorThunk } from './signingHelpers';

type SubmitYieldWithdrawPayload = {
    flowKey: string;
    flowData: YieldFlowResolvedData;
    amount: string;
    operation: YieldWithdrawOperation;
};

type SubmitYieldWithdrawThunkState = ComposeYieldWithdrawTransactionThunkState &
    SendEarnTransactionState;

type SubmitYieldWithdrawThunkDeps = SendEarnTransactionDeps & {
    services: DesktopAnalyticsDep;
};

export const submitYieldWithdrawThunk = createThunk<
    void,
    SubmitYieldWithdrawPayload,
    { state: SubmitYieldWithdrawThunkState; extra: SubmitYieldWithdrawThunkDeps }
>(
    `${YIELD_PREFIX}/thunk/submitWithdraw`,
    async ({ flowKey, flowData, amount, operation }, { dispatch, getState, extra }) => {
        const sessionParams = { flowType: 'withdraw', flowKey } as const;
        const device = selectDeviceByKey(getState(), selectSelectedDeviceKey(getState()));
        const reportSubmitError = (errorMessage = 'submit-failed') =>
            extra.services.analytics.report({
                type: events.yieldWithdrawEvent.name,
                payload: {
                    type: 'error',
                    operation,
                    action: 'continue',
                    networkSymbol: flowData.account.symbol,
                    vaultId: flowData.vault.id,
                    errorMessage,
                },
            });

        try {
            if (flowData.account.networkType !== 'ethereum') {
                throw new Error('Yield actions currently support only EVM accounts.');
            }

            dispatch(yieldActions.startSubmittingAction({ ...sessionParams, amount }));

            const { account } = flowData;

            const composeResult = await dispatch(
                composeYieldWithdrawTransactionThunk({ flowData, amount, operation }),
            ).unwrap();

            if (composeResult.type === 'error') {
                const isFeeError = isYieldWithdrawFeeError(composeResult.reason);

                reportSubmitError(composeResult.reason);
                dispatch(
                    yieldActions.setError({
                        ...sessionParams,
                        error: isFeeError
                            ? 'TR_EARN_YIELD_ERROR_FEE_ESTIMATION'
                            : 'TR_EARN_YIELD_ERROR_GENERIC',
                    }),
                );

                return;
            }

            const { unsignedTransaction } = composeResult;

            const userAcceptedTxSimulation = await dispatch(
                openEarnTransactionSimulationThunk(
                    {
                        flow: operation,
                        unsignedTx: unsignedTransaction,
                        account,
                    },
                    device,
                ),
            );

            if (userAcceptedTxSimulation === undefined) {
                return;
            }

            extra.services.analytics.report({
                type: events.yieldWithdrawEvent.name,
                payload: {
                    type: 'tx-simulation-modal',
                    operation,
                    action: userAcceptedTxSimulation.value === false ? 'cancel' : 'continue',
                    networkSymbol: account.symbol,
                    vaultId: flowData.vault.id,
                },
            });

            if (userAcceptedTxSimulation.value === false) {
                return;
            }

            const reviewToken = operation === 'redeem' ? flowData.receiptToken : flowData.token;

            const result = await sendEarnTransaction({
                account,
                amount,
                token: reviewToken,
                unsignedTransaction,
                device,
                txType: 'yield',
                simulation: userAcceptedTxSimulation,
                dispatch,
                getState,
            });

            // A deliberate user cancel — not reported as a failure.
            if (result.status === 'cancelled') {
                extra.services.analytics.report({
                    type: events.transactionCancelEvent.name,
                    payload: {
                        txType: 'yield',
                        networkSymbol: account.symbol,
                        stage: result.stage,
                    },
                });

                return;
            }

            dispatch(
                notifyEarnTransactionBroadcastThunk({
                    account,
                    txid: result.txid,
                    flow: `yield-${operation}`,
                }),
            );

            const receiptAmount =
                operation === 'redeem'
                    ? getConvertedOutputTokenBalanceToInputTokenAmount({
                          networkSymbol: account.symbol,
                          token: flowData.token,
                          outputToken: flowData.receiptToken,
                          outputTokenBalance: amount,
                          pricePerShareState: flowData.vault.state?.pricePerShareState,
                      })
                    : amount;

            dispatch(
                yieldActions.setPendingTx({
                    ...sessionParams,
                    tx: {
                        type: operation,
                        txid: result.txid,
                        amount,
                        fee: result.fee,
                        submittedAt: Date.now(),
                    },
                    receiptAmount,
                }),
            );
        } catch (error) {
            if (isEarnBroadcastError(error)) {
                dispatch(
                    transactionsActions.transactionBroadcastStatus({
                        account: flowData.account,
                        flow: `yield-${operation}`,
                        status: 'error',
                    }),
                );
            }
            console.error(error);
            reportSubmitError(getYieldSubmitErrorAnalyticsMessage(error));
            dispatch(showYieldSubmitErrorThunk({ ...sessionParams, error }));
        } finally {
            dispatch(yieldActions.finishSubmittingAction(sessionParams));
        }
    },
);
