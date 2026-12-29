import { Address } from '@suite/address';
import { Translation } from '@suite/intl';
import { Note } from '@trezor/components';

import { useTransactionReviewCard } from './TransactionReviewCardContext';

type TransactionReviewAddressProps = {
    value: string;
    /**
     * Shown before the device confirms it: an address the user has no need to compare, such as
     * one of their own. Any other address stays hidden behind a prompt to check it on the device.
     */
    isTrusted?: boolean;
    isChunked?: boolean;
};

export const TransactionReviewAddress = ({
    value,
    isTrusted = false,
    isChunked,
}: TransactionReviewAddressProps) => {
    const { state } = useTransactionReviewCard();

    return isTrusted || state === 'confirmed' ? (
        <Address value={value} isDeviceRendered isChunked={isChunked} />
    ) : (
        <Note>
            <Translation id="TR_SEND_ADDRESS_CONFIRMATION_NOTE" />
        </Note>
    );
};
