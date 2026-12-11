import { type DesktopAnalyticsDep } from '@suite/analytics';
import { events } from '@suite-common/analytics';
import { selectSelectedDevice } from '@suite-common/device';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    type ComposeYieldEvmTransactionErrorReason,
    type ComposeYieldEvmTransactionThunkState,
    type LidoTransactionData,
    type LidoTransactionKind,
    type YieldFlowDisplayToken,
    type YieldFlowType,
    composeYieldEvmTransactionThunk,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';

import {
    type SendEarnTransactionDeps,
    type SendEarnTransactionState,
    isEarnBroadcastError,
    openEarnTransactionSimulationThunk,
    sendEarnTransaction,
} from '../earnTransaction';
import { getYieldDeviceErrorMessage } from '../stablecoin-yield/signingHelpers';

const LIDO_PREFIX = '@wallet/lido';

// The fee modal and the review modal belong to the yield flows; a Lido transaction rides them as
// the yield flow it resembles until the staking engine drives its own review.
const YIELD_FLOW_TYPE_BY_KIND: Record<
    LidoTransactionKind,
    Extract<YieldFlowType, 'deposit' | 'withdraw'>
> = {
    stake: 'deposit',
    approve: 'withdraw',
    'request-withdrawal': 'withdraw',
    claim: 'withdraw',
};

// The review and the pending history entry show their amount as sent. An approval moves nothing
// and a claim only receives, so neither has an amount to show there.
const SENDS_AMOUNT_BY_KIND: Record<LidoTransactionKind, boolean> = {
    stake: true,
    approve: false,
    'request-withdrawal': true,
    claim: false,
};

type SubmitLidoTransactionPayload = {
    account: Account;
    kind: LidoTransactionKind;
    transaction: LidoTransactionData;
    // What the flow stakes, approves, unstakes or claims, in whole units of the token.
    amount: string;
    token: YieldFlowDisplayToken;
};

// As in the yield flows, a device failure is reported by a toast alone and a broadcast failure by
// a toast with the backend's answer next to what the flow says. The flow reports the rest.
export type SubmitLidoTransactionFailureReason =
    ComposeYieldEvmTransactionErrorReason | 'device' | 'broadcast' | 'unknown';

export type SubmitLidoTransactionResult =
    | { status: 'sent'; txid: string; fee: string }
    | { status: 'cancelled' }
    | { status: 'failed'; reason: SubmitLidoTransactionFailureReason };

export type SubmitLidoTransactionThunkState = ComposeYieldEvmTransactionThunkState &
    SendEarnTransactionState;

export type SubmitLidoTransactionThunkDeps = SendEarnTransactionDeps & {
    services: DesktopAnalyticsDep;
};

/** Composes, signs and broadcasts one Lido transaction. */
export const submitLidoTransactionThunk = createThunk<
    SubmitLidoTransactionResult,
    SubmitLidoTransactionPayload,
    { state: SubmitLidoTransactionThunkState; extra: SubmitLidoTransactionThunkDeps }
>(
    `${LIDO_PREFIX}/submitTransaction`,
    async ({ account, kind, transaction, amount, token }, { dispatch, getState, extra }) => {
        const flowType = YIELD_FLOW_TYPE_BY_KIND[kind];
        const device = selectSelectedDevice(getState());

        try {
            const composed = await dispatch(
                composeYieldEvmTransactionThunk({ account, ...transaction }),
            ).unwrap();

            if (composed.type === 'error') {
                return { status: 'failed', reason: composed.reason };
            }

            const feeSelection = await dispatch(
                openEarnTransactionSimulationThunk(
                    { flow: flowType, unsignedTx: composed.unsignedTransaction, account },
                    device,
                ),
            );

            if (feeSelection === undefined || feeSelection.value === false) {
                return { status: 'cancelled' };
            }

            const sendResult = await sendEarnTransaction({
                account,
                amount: SENDS_AMOUNT_BY_KIND[kind] ? amount : '0',
                token,
                unsignedTransaction: composed.unsignedTransaction,
                device,
                txType: 'stake',
                simulation: feeSelection,
                dispatch,
                getState,
            });

            if (sendResult.status === 'cancelled') {
                extra.services.analytics.report({
                    type: events.transactionCancelEvent.name,
                    payload: {
                        txType: 'stake',
                        networkSymbol: account.symbol,
                        stage: sendResult.stage,
                    },
                });

                return { status: 'cancelled' };
            }

            return { status: 'sent', txid: sendResult.txid, fee: sendResult.fee };
        } catch (error) {
            const deviceError = getYieldDeviceErrorMessage(error);

            if (deviceError) {
                dispatch(
                    notificationsActions.addToast({ type: 'sign-tx-error', error: deviceError }),
                );

                return { status: 'failed', reason: 'device' };
            }

            if (error instanceof Error && isEarnBroadcastError(error)) {
                dispatch(
                    notificationsActions.addToast({
                        type: 'broadcast-tx-error',
                        error: error.message,
                    }),
                );

                return { status: 'failed', reason: 'broadcast' };
            }

            return { status: 'failed', reason: 'unknown' };
        }
    },
);
