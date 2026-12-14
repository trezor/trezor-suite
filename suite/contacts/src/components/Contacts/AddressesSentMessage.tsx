import { Translation } from '@suite/intl';
import { CONTACT_OUTSTANDING_ADDRESS_COUNT } from '@suite-common/contacts';

import { type AnswerAddressRequestResult } from '../../answerAddressRequestThunk';

export type AddressesSentMessageProps = {
    result: AnswerAddressRequestResult;
};

/** What an answer sent, and why the set is short when the account ran out of fresh addresses. */
export const AddressesSentMessage = ({ result }: AddressesSentMessageProps) => {
    const sentCount = result.addresses.length;

    return (
        <>
            <Translation
                id="TR_CONTACTS_REQUEST_SENT_ADDRESSES"
                values={{ sentCount, newCount: result.newCount }}
            />
            {result.missingCount > 0 && (
                <>
                    {' '}
                    <Translation
                        id="TR_CONTACTS_REQUEST_SENT_SHORT"
                        values={{ sentCount, targetCount: CONTACT_OUTSTANDING_ADDRESS_COUNT }}
                    />
                </>
            )}
        </>
    );
};
