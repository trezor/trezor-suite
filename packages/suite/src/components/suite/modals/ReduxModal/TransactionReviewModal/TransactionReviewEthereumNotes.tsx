import { FeeRate } from '@suite/fees';
import { Translation } from '@suite/intl';
import { type TransactionReview } from '@suite-common/transaction-review';
import { getFee } from '@suite-common/wallet-utils';
import { Note, Text } from '@trezor/components';
import { CheckCircleIcon, GasPumpIcon } from '@trezor/icons';
import { hasEip1559MaxPriorityFee, isEip1559 } from '@trezor/network-ethereum-suite-common';
import { exhaustive } from '@trezor/type-utils';

import { useTransactionReviewContext } from './TransactionReviewContext/useTransactionReviewContext';

// The nonce comes from the flow whose transaction is in review, so one resolved for another flow
// never shows here. Every flow resolves the nonce it signs with before the device asks to confirm,
// so the note is normally there by the time the modal renders.
const getReviewEthereumNonce = (review: TransactionReview) => {
    switch (review.source) {
        case 'tronStake':
            return undefined;
        case 'yield':
            return review.txInfoState.precomposedForm?.ethereumNonce;
        // Send stores the resolved nonce; WalletConnect fills the form instead.
        case 'send':
            return (
                review.txInfoState.resolvedEthereumNonce ??
                review.txInfoState.precomposedForm?.ethereumNonce
            );
        case 'stake':
            return review.txInfoState.resolvedEthereumNonce;
        default:
            return exhaustive(review);
    }
};

export const TransactionReviewEthereumNotes = () => {
    const { review, account, precomposedTx: tx } = useTransactionReviewContext();
    const ethereumNonce = getReviewEthereumNonce(review);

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
