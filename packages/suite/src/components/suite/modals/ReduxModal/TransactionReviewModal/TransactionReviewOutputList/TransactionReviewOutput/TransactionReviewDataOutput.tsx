import {
    TransactionReviewOutputCard,
    type TransactionReviewOutputCardProps,
} from './TransactionReviewOutputCard';
import { TransactionReviewData } from '../../TransactionReviewCard/TransactionReviewData';
import { TransactionReviewLine } from '../../TransactionReviewCard/TransactionReviewLine';

type TransactionReviewDataOutputProps = Pick<
    TransactionReviewOutputCardProps,
    'title' | 'state'
> & {
    id: string;
    value: string;
};

/** A review row that is one value shown character for character as the device shows it. */
export const TransactionReviewDataOutput = ({
    id,
    title,
    state,
    value,
}: TransactionReviewDataOutputProps) => (
    <TransactionReviewOutputCard title={title} state={state}>
        <TransactionReviewLine id={id}>
            <TransactionReviewData value={value} />
        </TransactionReviewLine>
    </TransactionReviewOutputCard>
);
