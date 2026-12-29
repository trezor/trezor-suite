import { type ReactNode } from 'react';

import { type TransactionReviewRowState } from '@suite-common/transaction-review';
import { Card, Column, H4, Row } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { TransactionReviewCardContext } from './TransactionReviewCardContext';
import { TransactionReviewOutputStatus } from '../TransactionReviewOutputList/TransactionReviewOutputStatus';

type TransactionReviewCardProps = {
    title: ReactNode;
    state: TransactionReviewRowState;
    networkSymbol: NetworkSymbol;
    /** Amounts on the card are also shown in the fiat currency. */
    isFiatVisible?: boolean;
    /** `TransactionReviewLine`s. */
    children: ReactNode;
};

/** One screen of the device, as a titled card of the values the user checks on it. */
export const TransactionReviewCard = ({
    title,
    state,
    networkSymbol,
    isFiatVisible = false,
    children,
}: TransactionReviewCardProps) => (
    <Card
        paddingType="small"
        type={state === 'confirmed' ? 'contrast' : 'raised'}
        header={
            <Row gap={12}>
                <TransactionReviewOutputStatus state={state} />
                <H4
                    margin={{ left: 4 }}
                    typographyStyle={state !== 'unconfirmed' ? 'body-sm-strong' : 'body-sm'}
                >
                    {title}
                </H4>
            </Row>
        }
    >
        <TransactionReviewCardContext.Provider value={{ state, networkSymbol, isFiatVisible }}>
            <Column gap={16} padding={{ left: 32 }}>
                {children}
            </Column>
        </TransactionReviewCardContext.Provider>
    </Card>
);
