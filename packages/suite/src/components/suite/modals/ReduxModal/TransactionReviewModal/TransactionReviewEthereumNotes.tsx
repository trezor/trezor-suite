import { FeeRate } from '@suite/fees';
import { Translation } from '@suite/intl';
import { type StakingRootState, selectStakingReview } from '@suite-common/earn-staking';
import {
    type SendRootState,
    type StakeRootState,
    type TronStakeRootState,
    type YieldRootState,
    selectPrecomposedSendForm,
    selectResolvedEthereumNonce,
    selectStake,
    selectTronStakeTxReview,
    selectYieldTxReview,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getFee } from '@suite-common/wallet-utils';
import { Note, Text } from '@trezor/components';
import { CheckCircleIcon, GasPumpIcon } from '@trezor/icons';
import { hasEip1559MaxPriorityFee, isEip1559 } from '@trezor/network-ethereum-suite-common';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import { useSelector } from '#src/hooks/suite/useSelector';

type TransactionReviewEthereumState = SendRootState &
    StakeRootState &
    StakingRootState &
    TronStakeRootState &
    YieldRootState;

type TransactionReviewEthereumNotesProps = {
    account: Account & { networkType: 'ethereum' };
    tx: GeneralPrecomposedTransactionFinal;
};

// The nonce shown must come from the flow whose transaction is actually under review. This mirrors
// getTransactionReview() in utils.ts and keys off each flow's own precomposedTx, so a
// nonce resolved for one flow can never leak into another's review (each flow only sets its own
// state). Every flow resolves the exact signed-with nonce before the device button-request fires,
// so it's normally set by the time this modal renders; the Note simply doesn't render until then.
const selectReviewEthereumNonce = (state: TransactionReviewEthereumState) => {
    if (selectTronStakeTxReview(state).precomposedTx) return undefined; // TRON has no EVM nonce
    const yieldTxReview = selectYieldTxReview(state);
    if (yieldTxReview.precomposedTx) return yieldTxReview.precomposedForm?.ethereumNonce;
    if (state.wallet.send?.precomposedTx) {
        // Send stores the resolved nonce; WalletConnect fills precomposedForm instead.
        return (
            selectResolvedEthereumNonce(state) ?? selectPrecomposedSendForm(state)?.ethereumNonce
        );
    }

    const stakingReview = selectStakingReview(state);
    if (stakingReview !== null) {
        const { details } = stakingReview.step;

        if (details?.kind === 'ethereum') {
            return details.nonce;
        }

        return undefined;
    }

    return selectStake(state).resolvedEthereumNonce; // the stake form (getTransactionReview fallback)
};

export const TransactionReviewEthereumNotes = ({
    account,
    tx,
}: TransactionReviewEthereumNotesProps) => {
    const ethereumNonce = useSelector(selectReviewEthereumNonce);

    const fee = getFee(account.networkType, tx);

    return (
        <>
            {ethereumNonce !== undefined && (
                <Note data-testid="@modal/header/nonce" icon={CheckCircleIcon}>
                    <Translation id="TR_NONCE" />
                    {': '}
                    <Text data-testid="@modal/header/nonce/value">{ethereumNonce}</Text>
                </Note>
            )}
            <Note data-testid="@modal/header/gas-limit" icon={GasPumpIcon}>
                <Translation id="TR_GAS_LIMIT" />
                {': '}
                <Text data-testid="@modal/header/gas-limit/value">{tx.feeLimit}</Text>
            </Note>
            <Note data-testid="@modal/header/fee-per-gas" icon={GasPumpIcon}>
                <Translation id={isEip1559(tx) ? 'TR_MAX_FEE_PER_GAS' : 'TR_GAS_PRICE'} />
                {': '}
                <FeeRate feeRate={fee} networkType={account.networkType} />
            </Note>
            {hasEip1559MaxPriorityFee(tx) && (
                <Note data-testid="@modal/header/priority-fee" icon={GasPumpIcon}>
                    <Translation id="TR_MAX_PRIORITY_FEE_PER_GAS" />
                    {': '}
                    <FeeRate feeRate={tx.maxPriorityFeePerGas} networkType={account.networkType} />
                </Note>
            )}
        </>
    );
};
