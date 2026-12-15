import { type ReactNode } from 'react';

import { Text } from '@trezor/components';

import {
    TransactionReviewOutputCard,
    type TransactionReviewOutputCardProps,
} from './TransactionReviewOutputCard';
import { TransactionReviewLine } from '../../TransactionReviewCard/TransactionReviewLine';

type TransactionReviewTextOutputProps = Pick<
    TransactionReviewOutputCardProps,
    'title' | 'state'
> & {
    id: string;
    children: ReactNode;
};

/** A review row that says something in plain words, such as what a flow does or who provides it. */
export const TransactionReviewTextOutput = ({
    id,
    title,
    state,
    children,
}: TransactionReviewTextOutputProps) => (
    <TransactionReviewOutputCard title={title} state={state}>
        <TransactionReviewLine id={id}>
            <Text>{children}</Text>
        </TransactionReviewLine>
    </TransactionReviewOutputCard>
);
