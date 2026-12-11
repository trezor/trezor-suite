import { Translation, type TranslationKey } from '@suite/intl';
import { type YieldPendingTransactionState } from '@suite-common/wallet-core';
import { PENDING_TRANSACTION_TIME_ESTIMATE_SECONDS } from '@trezor/product-components';

import { EarnPendingTransaction } from '../../common/EarnPendingTransaction';

type YieldPendingTransactionProps = {
    pendingTransaction: YieldPendingTransactionState;
    onTxClick: (txid: string) => void;
};

const getPendingTransactionLabel = (kind: YieldPendingTransactionState['type']): TranslationKey => {
    switch (kind) {
        case 'approve':
            return 'TR_EXCHANGE_APPROVAL_FORM_CONFIRMING_APPROVAL';
        case 'revoke':
            return 'TR_EXCHANGE_APPROVAL_FORM_REVOKING_APPROVAL';
        case 'deposit':
            return 'TR_EARN_YIELD_PENDING_DEPOSIT';
        case 'withdraw':
        case 'redeem':
            return 'TR_EARN_YIELD_PENDING_WITHDRAW';
        case 'wrap':
            return 'TR_EARN_YIELD_PENDING_WRAP';
        case 'unwrap':
            return 'TR_EARN_YIELD_PENDING_UNWRAP';
        case 'claim':
            return 'TR_EARN_YIELD_PENDING_CLAIM';
    }
};

export const YieldPendingTransaction = ({
    pendingTransaction,
    onTxClick,
}: YieldPendingTransactionProps) => (
    <EarnPendingTransaction
        txid={pendingTransaction.txid}
        title={<Translation id={getPendingTransactionLabel(pendingTransaction.type)} />}
        onTxClick={onTxClick}
        timeEstimateSeconds={PENDING_TRANSACTION_TIME_ESTIMATE_SECONDS}
    />
);
