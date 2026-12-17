import { type AnalyticsDep, events } from '@suite-common/analytics';
import { type TrezorDevice } from '@suite-common/suite-types';
import { getNetwork } from '@suite-common/wallet-config';
import { asAmountUnit, getAccountIdentity, unitsToSubunits } from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { asCoinSymbol } from '@trezor/connect-common';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { type FreezeThunkArguments, composeTronFreezeFeeLevelsThunk } from './composeFreeze';
import { buildFreezeContract, buildFreezeReviewForm } from './freezeContract';
import {
    type NotifyEarnTransactionBroadcastThunkState,
    notifyEarnTransactionBroadcastThunk,
} from '../../../../earn/earnTransactionsThunks';
import { transactionsActions } from '../../../../transactions/transactionsActions';
import {
    type AddFakePendingTronTxThunkState,
    addFakePendingTronTxThunk,
} from '../../../../transactions/transactionsThunks';
import { TRON_STAKE_MODULE } from '../../shared/constants';
import { signTronContract } from '../../shared/signTronContract';
import { tronStakeActions } from '../../tronStakingReducer';
import { type TronFlow } from '../../tronStakingTypes';

interface SubmitFreezeThunkArguments extends FreezeThunkArguments {
    device: TrezorDevice;
    requestPushApproval: () => Promise<boolean>;
    onSigningStart?: () => void;
    onSettled?: () => void;
}

type SubmitTronFreezeThunkState = AddFakePendingTronTxThunkState &
    NotifyEarnTransactionBroadcastThunkState;

type SubmitTronFreezeThunkDeps = WithServices<AnalyticsDep>;

export const submitTronFreezeThunk = createThunk<
    void,
    SubmitFreezeThunkArguments,
    { state: SubmitTronFreezeThunkState; extra: SubmitTronFreezeThunkDeps }
>(
    `${TRON_STAKE_MODULE}/submitTronFreezeThunk`,
    async (
        { account, device, amount, resourceType, requestPushApproval, onSigningStart, onSettled },
        { dispatch, extra },
    ) => {
        const { key: accountKey } = account;
        const flow: TronFlow = 'stake';
        const transaction = { flow: 'freeze', parentFlow: flow } as const;

        if (account.networkType !== 'tron') {
            dispatch(
                tronStakeActions.submitFinished({
                    accountKey,
                    flow,
                    error: { kind: 'compose-failed', message: 'Invalid network type.' },
                }),
            );

            return;
        }

        const contract = buildFreezeContract(account, amount, resourceType);

        if (!contract) {
            dispatch(
                tronStakeActions.submitFinished({
                    accountKey,
                    flow,
                    error: { kind: 'compose-failed', message: 'Invalid owner address.' },
                }),
            );

            return;
        }

        dispatch(tronStakeActions.submitStarted({ accountKey, flow }));

        try {
            const composed = await dispatch(
                composeTronFreezeFeeLevelsThunk({ account, amount, resourceType }),
            )
                .unwrap()
                .catch(() => undefined);
            const precomposedTx = composed?.normal?.type === 'final' ? composed.normal : undefined;

            if (!precomposedTx) {
                dispatch(
                    tronStakeActions.submitFinished({
                        accountKey,
                        flow,
                        error: { kind: 'compose-failed' },
                    }),
                );

                return;
            }

            dispatch(
                tronStakeActions.storePrecomposedTransaction({
                    precomposedTx,
                    precomposedForm: buildFreezeReviewForm(resourceType),
                    accountKey,
                }),
            );

            onSigningStart?.();

            const signResult = await signTronContract({
                account,
                device,
                contract,
            });

            if ('error' in signResult) {
                if (signResult.error.kind === 'cancelled') {
                    extra.services.analytics.report({
                        type: events.transactionCancelEvent.name,
                        payload: {
                            txType: 'stake',
                            flow: transaction.flow,
                            parentFlow: transaction.parentFlow,
                            networkSymbol: account.symbol,
                            stage: 'signing',
                        },
                    });
                }

                dispatch(
                    tronStakeActions.submitFinished({ accountKey, flow, error: signResult.error }),
                );

                return;
            }

            dispatch(
                tronStakeActions.storeSignedTransaction({
                    serializedTx: { tx: signResult.serializedTx, symbol: account.symbol },
                }),
            );

            const isPushApproved = await requestPushApproval();

            if (!isPushApproved) {
                extra.services.analytics.report({
                    type: events.transactionCancelEvent.name,
                    payload: {
                        txType: 'stake',
                        flow: transaction.flow,
                        parentFlow: transaction.parentFlow,
                        networkSymbol: account.symbol,
                        stage: 'review',
                    },
                });
                dispatch(
                    tronStakeActions.submitFinished({
                        accountKey,
                        flow,
                        error: { kind: 'cancelled' },
                    }),
                );

                return;
            }

            const pushResult = await TrezorBlockchain.pushTransaction({
                tx: signResult.serializedTx,
                coin: asCoinSymbol(account.symbol),
                identity: getAccountIdentity(account),
            });

            if (!pushResult.success) {
                dispatch(
                    transactionsActions.transactionBroadcastStatus({
                        account,
                        ...transaction,
                        status: 'error',
                    }),
                );
                dispatch(
                    tronStakeActions.submitFinished({
                        accountKey,
                        flow,
                        error: { kind: 'broadcast-failed', message: pushResult.error.message },
                    }),
                );

                return;
            }

            const { txid } = pushResult.payload;

            const stakeAmount = unitsToSubunits({
                value: asAmountUnit(new BigNumber(amount)),
                decimals: getNetwork(account.symbol).decimals,
            }).toString();

            dispatch(
                addFakePendingTronTxThunk({
                    account,
                    txid,
                    amount: '0',
                    fee: precomposedTx.fee ?? '0',
                    type: 'self',
                    target: { addresses: [account.descriptor], amount: stakeAmount },
                    tronSpecific: {
                        contractType: 'FreezeBalanceV2Contract',
                        operation: 'freeze',
                        resource: resourceType === 'energy' ? 'ENERGY' : 'BANDWIDTH',
                        stakeAmount,
                        bandwidthUsage: new BigNumber(precomposedTx.fee).isZero()
                            ? String(precomposedTx.bytes)
                            : undefined,
                    },
                }),
            );

            dispatch(
                notifyEarnTransactionBroadcastThunk({ account, device, txid, ...transaction }),
            );
            dispatch(
                tronStakeActions.submitFinished({
                    accountKey,
                    flow,
                    txid,
                    freeze: { amount, resourceType },
                }),
            );
        } finally {
            onSettled?.();
            dispatch(tronStakeActions.discardTransaction());
        }
    },
);
