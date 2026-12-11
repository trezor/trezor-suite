import { type ReactNode } from 'react';

import { Address } from '@suite/address';
import { Translation } from '@suite/intl';
import {
    PENDING_TRANSACTION_TIME_ESTIMATE_SECONDS,
    PendingTransactionInfo,
} from '@trezor/product-components';

type EarnPendingTransactionProps = {
    txid: string;
    title: ReactNode;
    onTxClick: (txid: string) => void;
};

export const EarnPendingTransaction = ({ txid, title, onTxClick }: EarnPendingTransactionProps) => (
    <PendingTransactionInfo
        title={title}
        txidLabel={<Translation id="TR_EXCHANGE_APPROVAL_FORM_TRANSACTION_ID" />}
        txidComponent={
            <Address
                isTruncated
                isChunked={false}
                value={txid}
                intent="brand"
                typographyStyle="body-md"
                data-testid="@pending-transaction/txid/value"
            />
        }
        timeEstimateSeconds={PENDING_TRANSACTION_TIME_ESTIMATE_SECONDS}
        onTxClick={() => onTxClick(txid)}
    />
);
