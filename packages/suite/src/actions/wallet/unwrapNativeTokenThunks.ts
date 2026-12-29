import { type AnalyticsDep, events } from '@suite-common/analytics';
import { selectSelectedDevice } from '@suite-common/device';
import { notificationsActions } from '@suite-common/toast-notifications';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import {
    type ComposeYieldUnwrapTransactionThunkState,
    type YieldFlowDisplayToken,
    type YieldWithdrawOperation,
    composeYieldUnwrapTransactionThunk,
    transactionsActions,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';

import {
    type SendEarnTransactionDeps,
    type SendEarnTransactionState,
    isEarnBroadcastError,
    openEarnTransactionSimulationThunk,
    sendEarnTransaction,
} from './earnTransaction';
import {
    getYieldDeviceErrorMessage,
    getYieldSubmitErrorAnalyticsMessage,
    logYieldSubmitError,
} from './stablecoin-yield/signingHelpers';

const UNWRAP_NATIVE_TOKEN_PREFIX = '@wallet/unwrap-native-token';

type UnwrapNativeTokenPayload = {
    account: Account;
    token: YieldFlowDisplayToken & { contractAddress: string };
    unwrapAmount: string;
    yieldFlow?: {
        operation: YieldWithdrawOperation;
        vaultId?: string;
    };
};

type SubmitUnwrapNativeTokenThunkState = ComposeYieldUnwrapTransactionThunkState &
    SendEarnTransactionState;

type SubmitUnwrapNativeTokenThunkDeps = SendEarnTransactionDeps & {
    services: AnalyticsDep;
};

export const submitUnwrapNativeTokenThunk = createThunk<
    { txid: string; fee: string; nonce: number } | undefined,
    UnwrapNativeTokenPayload,
    { state: SubmitUnwrapNativeTokenThunkState; extra: SubmitUnwrapNativeTokenThunkDeps }
>(
    `${UNWRAP_NATIVE_TOKEN_PREFIX}/submit`,
    async ({ account, token, unwrapAmount, yieldFlow }, { dispatch, getState, extra }) => {
        const device = selectSelectedDevice(getState());
        // An in-flow unwrap belongs to the withdraw funnel, so its failures are reported there
        // rather than as a standalone yield/unwrap. Only the broadcast unwrap transaction is
        // resolved by `useYieldPendingTransactionTracking`, so these pre-broadcast failures are the
        // withdraw event's only view of them and cannot double-count. The `unwrap-` prefix keeps
        // them apart from failures of the withdraw transaction itself.
        const reportError = (errorMessage: string) => {
            if (yieldFlow) {
                extra.services.analytics.report({
                    type: events.yieldWithdrawEvent.name,
                    payload: {
                        type: 'error',
                        action: 'continue',
                        operation: yieldFlow.operation,
                        networkSymbol: account.symbol,
                        vaultId: yieldFlow.vaultId,
                        errorMessage: `unwrap-${errorMessage}`,
                    },
                });

                return;
            }

            extra.services.analytics.report({
                type: events.yieldUnwrapEvent.name,
                payload: {
                    type: 'error',
                    action: 'continue',
                    networkSymbol: account.symbol,
                    errorMessage,
                },
            });
        };

        try {
            const result = await dispatch(
                composeYieldUnwrapTransactionThunk({ account, token, unwrapAmount }),
            ).unwrap();

            if (result.type === 'error') {
                reportError(result.reason);
                dispatch(
                    notificationsActions.addToast({
                        type: 'sign-tx-error',
                        error: `Failed to compose unwrap transaction (${result.reason}).`,
                    }),
                );

                return undefined;
            }

            const userAcceptedTxSimulation = await dispatch(
                openEarnTransactionSimulationThunk(
                    {
                        flow: 'unwrap',
                        unsignedTx: result.unsignedTransaction,
                        account,
                    },
                    device,
                ),
            );

            if (userAcceptedTxSimulation === undefined) {
                return undefined;
            }

            if (!yieldFlow) {
                extra.services.analytics.report({
                    type: events.yieldUnwrapEvent.name,
                    payload: {
                        type: 'tx-simulation-modal',
                        action: userAcceptedTxSimulation.value === false ? 'cancel' : 'continue',
                        networkSymbol: account.symbol,
                    },
                });
            }

            if (userAcceptedTxSimulation.value === false) {
                return undefined;
            }

            const sendResult = await sendEarnTransaction({
                account,
                amount: unwrapAmount,
                token,
                unsignedTransaction: result.unsignedTransaction,
                device,
                txType: 'yield',
                simulation: userAcceptedTxSimulation,
                dispatch,
                getState,
            });

            if (sendResult.status === 'cancelled') {
                extra.services.analytics.report({
                    type: events.transactionCancelEvent.name,
                    payload: {
                        txType: 'yield',
                        networkSymbol: account.symbol,
                        stage: sendResult.stage,
                    },
                });

                return undefined;
            }

            dispatch(
                transactionsActions.transactionBroadcastStatus({
                    account,
                    flow: 'unwrap',
                    status: 'success',
                    txid: sendResult.txid,
                }),
            );

            if (!yieldFlow) {
                extra.services.analytics.report({
                    type: events.yieldUnwrapEvent.name,
                    payload: {
                        type: 'sent',
                        action: 'continue',
                        networkSymbol: account.symbol,
                    },
                });
            }

            dispatch(
                notificationsActions.addToast({
                    type: 'tx-unwrap',
                    isYieldFlowStep: !!yieldFlow,
                    descriptor: account.descriptor,
                    symbol: account.symbol,
                    txid: sendResult.txid,
                    amount: unwrapAmount,
                    metadata: {
                        send: {
                            symbol: account.symbol,
                            displaySymbol: token.symbol,
                            contractAddress: token.contractAddress,
                            amount: unwrapAmount,
                        },
                        receive: {
                            symbol: account.symbol,
                            displaySymbol: getNetworkDisplaySymbol(account.symbol),
                            amount: unwrapAmount,
                        },
                    },
                    style: { maxWidth: 'auto' },
                }),
            );

            return { txid: sendResult.txid, fee: sendResult.fee, nonce: sendResult.nonce };
        } catch (error) {
            const isBroadcastError = isEarnBroadcastError(error);
            if (isBroadcastError) {
                dispatch(
                    transactionsActions.transactionBroadcastStatus({
                        account,
                        flow: 'unwrap',
                        status: 'error',
                    }),
                );
            }
            logYieldSubmitError('Native token unwrap failed', error);
            reportError(getYieldSubmitErrorAnalyticsMessage(error));
            dispatch(
                notificationsActions.addToast({
                    type: isBroadcastError ? 'broadcast-tx-error' : 'sign-tx-error',
                    error:
                        getYieldDeviceErrorMessage(error) ??
                        (error instanceof Error ? error.message : String(error)),
                }),
            );

            return undefined;
        }
    },
);
