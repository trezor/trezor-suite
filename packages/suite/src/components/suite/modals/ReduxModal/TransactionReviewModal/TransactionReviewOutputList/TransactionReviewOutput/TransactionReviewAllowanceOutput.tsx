import { Translation, useTranslation } from '@suite/intl';
import { type TransactionReviewRowState } from '@suite-common/transaction-review';
import { isAllowanceUnlimited } from '@suite-common/wallet-utils';
import { type TokenInfo } from '@trezor/connect';

import { TransactionReviewOutputCard } from './TransactionReviewOutputCard';
import { TransactionReviewAmount } from '../../TransactionReviewCard/TransactionReviewAmount';
import { TransactionReviewData } from '../../TransactionReviewCard/TransactionReviewData';
import { TransactionReviewLine } from '../../TransactionReviewCard/TransactionReviewLine';
import { useTransactionReviewFlow } from '../../TransactionReviewContext/useTransactionReviewContext';

type TransactionReviewAllowanceOutputProps = {
    /** The allowance, in the smallest unit of the token. */
    value: string;
    /** The name of the chain. */
    value2?: string;
    token?: TokenInfo;
    state: TransactionReviewRowState;
};

/** The allowance a token approval grants, or the token whose allowance a revoke takes back. */
export const TransactionReviewAllowanceOutput = ({
    value,
    value2 = '',
    token,
    state,
}: TransactionReviewAllowanceOutputProps) => {
    const { translationString } = useTranslation();
    const isApproval = useTransactionReviewFlow().evmTxType === 'approve';
    const isUnlimited =
        typeof token?.decimals === 'number' &&
        isAllowanceUnlimited({ amount: value, decimals: token.decimals, isSubunit: true });
    const allowanceText = isUnlimited ? translationString('TR_APPROVE_AMOUNT_UNLIMITED') : value;

    return (
        <TransactionReviewOutputCard
            title={isApproval ? 'TR_APPROVE_DATA_TITLE' : 'TR_REVOKE_DATA_TITLE'}
            state={state}
        >
            <TransactionReviewLine
                id="approve-amount"
                label={
                    <Translation
                        id={isApproval ? 'TR_APPROVE_AMOUNT_TITLE' : 'TR_REVOKE_AMOUNT_TITLE'}
                    />
                }
            >
                {isApproval && !isUnlimited ? (
                    <TransactionReviewAmount value={value} token={token} />
                ) : (
                    <TransactionReviewData
                        value={(!isApproval && token?.symbol) || allowanceText}
                    />
                )}
            </TransactionReviewLine>
            <TransactionReviewLine id="approve-chain" label={<Translation id="TR_CHAIN" />}>
                <TransactionReviewData value={value2} />
            </TransactionReviewLine>
        </TransactionReviewOutputCard>
    );
};
