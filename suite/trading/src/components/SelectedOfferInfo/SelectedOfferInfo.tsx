import { type ReactNode } from 'react';

import { Column } from '@trezor/components';

type SelectedOfferInfoProps = {
    cryptoAmount: ReactNode;
    children: ReactNode;
};

export const SelectedOfferInfo = ({ cryptoAmount, children }: SelectedOfferInfoProps) => (
    <Column gap={20} data-testid="@trading/form/info">
        {cryptoAmount}
        <Column gap={8}>{children}</Column>
    </Column>
);
