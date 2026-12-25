import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';

import { EarnInfoRow } from './EarnInfoRow';

type EarnTransactionRowProps = {
    heading?: ReactNode;
    subheading?: ReactNode;
};

export const EarnTransactionRow = ({ heading, subheading }: EarnTransactionRowProps) => (
    <EarnInfoRow
        heading={heading ?? <Translation id="TR_EARN_SIGN_TRANSACTION" />}
        subheading={subheading}
        content={{ text: <Translation id="TR_TRADING_NETWORK_FEE" />, isBadge: true }}
    />
);
