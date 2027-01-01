import { RecipientHistoryNote, useRecipientHistoryNote } from '@suite/recipient-history';

import { useRecipient } from './useRecipient';

type RecipientHistoryHintProps = {
    outputId: number;
};

export const RecipientHistoryHint = ({ outputId }: RecipientHistoryHintProps) => {
    const { account, hasError, recipientAddress, ownAccount } = useRecipient(outputId);
    const variant = useRecipientHistoryNote({ accountKey: account.key, recipientAddress });

    // Sending to an own account is safe, so its history would only add noise.
    if (hasError || ownAccount || !variant) {
        return null;
    }

    return <RecipientHistoryNote variant={variant} />;
};
