import { type TranslationKey } from '@suite/intl';
import { type TransactionReviewRowState } from '@suite-common/transaction-review';
import { getIsUpdatedSendFlow } from '@suite-common/wallet-utils';

import { TransactionReviewOutputAddress } from './TransactionReviewOutputAddress';
import { TransactionReviewOutputCard } from './TransactionReviewOutputCard';
import { TransactionReviewAddress } from '../../TransactionReviewCard/TransactionReviewAddress';
import { TransactionReviewData } from '../../TransactionReviewCard/TransactionReviewData';
import { TransactionReviewLine } from '../../TransactionReviewCard/TransactionReviewLine';
import { useTransactionReviewContext } from '../../TransactionReviewContext/useTransactionReviewContext';

type TransactionReviewRecipientOutputProps = {
    type: 'address' | 'regular_legacy' | 'data';
    value: string;
    state: TransactionReviewRowState;
    /** A flow names the row after what it does; a payment names it after what it holds. */
    title?: TranslationKey;
};

/** Where the transaction goes: its recipient address, or the calldata of its contract call. */
export const TransactionReviewRecipientOutput = ({
    type,
    value,
    state,
    title,
}: TransactionReviewRecipientOutputProps) => {
    const { device } = useTransactionReviewContext();
    // Firmware before the updated send flow shows the address on its first screen.
    const isShownOnFirstScreen = type === 'regular_legacy' && !getIsUpdatedSendFlow(device);
    const defaultTitle = type === 'data' ? 'DATA' : 'TR_RECIPIENT_ADDRESS';

    return (
        <TransactionReviewOutputCard title={title ?? defaultTitle} state={state}>
            <TransactionReviewLine id={type}>
                {type === 'data' && <TransactionReviewData value={value} />}
                {isShownOnFirstScreen && <TransactionReviewAddress value={value} isTrusted />}
                {type !== 'data' && !isShownOnFirstScreen && (
                    <TransactionReviewOutputAddress value={value} />
                )}
            </TransactionReviewLine>
        </TransactionReviewOutputCard>
    );
};
