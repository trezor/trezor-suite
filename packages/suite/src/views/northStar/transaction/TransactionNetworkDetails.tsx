import { Translation } from '@suite/intl';
import { Column } from '@trezor/components';

import { DetailRow } from './DetailRow';
import { type NetworkDetailRow } from './transactionNetworkDetails';

type TransactionNetworkDetailsProps = {
    rows: readonly NetworkDetailRow[];
};

export const TransactionNetworkDetails = ({ rows }: TransactionNetworkDetailsProps) => (
    <Column gap={12} alignItems="stretch" data-testid="@north-star/transaction/network-details">
        {rows.map(({ label, value }) => (
            <DetailRow key={label} label={<Translation id={label} />}>
                {value}
            </DetailRow>
        ))}
    </Column>
);
