import { Translation, type TranslationKey } from '@suite/intl';
import { type YieldPendingTransactionState } from '@suite-common/wallet-core';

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
        case 'withdraw':
        case 'redeem':
        case 'wrap':
        case 'unwrap':
        case 'claim':
            return 'TR_CONFIRMING_TX';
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
    />
);
