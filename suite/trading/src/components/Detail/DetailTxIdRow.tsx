import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { InfoItem } from '@trezor/components';

type DetailTxIdRowProps = {
    children: ReactNode;
};

export const DetailTxIdRow = ({ children }: DetailTxIdRowProps) => (
    <InfoItem label={<Translation id="TR_TRADING_DETAIL_TRANSACTION_ID" />} direction="row">
        {children}
    </InfoItem>
);
