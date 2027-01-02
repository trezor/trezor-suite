import { type DesktopAnalyticsDep } from '@suite/analytics';
import { closeModal } from '@suite/modal';
import { type RegionsRootState, selectIsRegionRestricted } from '@suite/regions';
import { events } from '@suite-common/analytics';
import { selectSelectedDevice } from '@suite-common/device';
import {
    type ComposeYieldDepositTransactionThunkState,
    YIELD_PREFIX,
    type YieldFlowResolvedData,
    composeYieldDepositTransactionThunk,
    getYieldDepositErrorTranslationKey,
    notifyEarnTransactionBroadcastThunk,
    openYieldApproveModal,
    setYieldError,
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

type SubmitYieldDepositPayload = {
    flowKey: string;
    flowData: YieldFlowResolvedData;
    amount: string;
};

export type SubmitYieldDepositThunkState = ComposeYieldDepositTransactionThunkState &
    SendEarnTransactionState &
    RegionsRootState;

export type SubmitYieldDepositThunkDeps = SendEarnTransactionDeps & {
    services: DesktopAnalyticsDep;
};

export const submitYieldDepositThunk = createThunk<
    void,
    SubmitYieldDepositPayload,
    { state: SubmitYieldDepositThunkState; extra: SubmitYieldDepositThunkDeps }
>(
    `${YIELD_PREFIX}/thunk/submitDeposit`,
    async ({ flowKey, flowData, amount }, { dispatch, getState, extra }) => {
        const device = selectSelectedDevice(getState());
        const flowType = 'deposit' as const;

        try {
            dispatch(yieldActions.startSubmittingAction({ flowType, flowKey, amount }));

            const result = await dispatch(
                composeYieldDepositTransactionThunk({ flowData, amount }),
            ).unwrap();

            if (selectIsRegionRestricted(getState())) return;

            if (result.type === 'error') {
                extra.services.analytics.report({
                    type: events.yieldDepositEvent.name,
                    payload: {
                        type: 'error',
                        action: 'continue',
                        networkSymbol: flowData.account.symbol,
                        vaultId: flowData.vault.id,
                        errorMessage: result.reason,
                    },
                });
                setYieldError({
                    dispatch,
                    flowType,
                    flowKey,
                    error: getYieldDepositErrorTranslationKey(result.reason),
                });

                return;
            }

            if (result.type === 'revoke-required') {
                dispatch(yieldActions.enterModifyMode({ flowType, flowKey }));
                dispatch(yieldActions.setRevokeRequired({ flowType, flowKey }));

                return;
            }

            if (result.type === 'approval-required') {
                dispatch(yieldActions.enterModifyMode({ flowType, flowKey }));

                openYieldApproveModal({
                    dispatch,
                    flowKey,
                    flowType,
                    flowData,
                    amount,
                    spender: result.spender,
                    txType: 'approve',
                });

                return;
            }

            const userAcceptedTxSimulation = await dispatch(
                openEarnTransactionSimulationThunk(
                    {
                        flow: flowType,
                        unsignedTx: result.unsignedTransaction,
                        account: flowData.account,
                    },
                    device,
                ),
            );

            if (userAcceptedTxSimulation === undefined) {
                return;
            }

            extra.services.analytics.report({
                type: events.yieldDepositEvent.name,
                payload: {
                    type: 'tx-simulation-modal',
                    action: userAcceptedTxSimulation.value === false ? 'cancel' : 'continue',
                    networkSymbol: flowData.account.symbol,
                    vaultId: flowData.vault.id,
                },
            });

            if (userAcceptedTxSimulation.value === false) {
                return;
            }

            // The region can change while the user is reviewing the simulation.
            if (selectIsRegionRestricted(getState())) {
                userAcceptedTxSimulation.resolve();
                dispatch(closeModal());

                return;
            }

            const sendResult = await sendEarnTransaction({
                account: flowData.account,
                amount,
                token: flowData.token,
                unsignedTransaction: result.unsignedTransaction,
                device,
                txType: 'yield',
                simulation: userAcceptedTxSimulation,
                dispatch,
                getState,
            });

            // A deliberate user cancel — not reported as a failure.
            if (sendResult.status === 'cancelled') {
                extra.services.analytics.report({
                    type: events.transactionCancelEvent.name,
                    payload: {
                        txType: 'yield',
                        networkSymbol: flowData.account.symbol,
                        stage: sendResult.stage,
                    },
                });

                return;
            }

            dispatch(
                notifyEarnTransactionBroadcastThunk({
                    account: flowData.account,
                    txid: sendResult.txid,
                    flow: 'yield-deposit',
                }),
            );

            dispatch(
                yieldActions.setPendingTx({
                    flowType,
                    flowKey,
                    tx: {
                        type: flowType,
                        txid: sendResult.txid,
                        amount,
                        fee: sendResult.fee,
                        submittedAt: Date.now(),
                    },
                    receiptAmount: result.receiptAmount,
                }),
            );
        } catch (error) {
            if (isEarnBroadcastError(error)) {
                dispatch(
                    transactionsActions.transactionBroadcastStatus({
                        account: flowData.account,
                        flow: 'yield-deposit',
                        status: 'error',
                    }),
                );
            }
            console.error(error);
            extra.services.analytics.report({
                type: events.yieldDepositEvent.name,
                payload: {
                    type: 'error',
                    action: 'continue',
                    networkSymbol: flowData.account.symbol,
                    vaultId: flowData.vault.id,
                    errorMessage: getYieldSubmitErrorAnalyticsMessage(error),
                },
            });
            dispatch(showYieldSubmitErrorThunk({ flowType, flowKey, error }));
        } finally {
            dispatch(yieldActions.finishSubmittingAction({ flowType, flowKey }));
        }
    },
);
