import { type ContactNameError, MAX_CONTACT_NAME_LENGTH } from '@suite-common/contacts';
import { exhaustive } from '@trezor/type-utils';

export type ContactNameErrorMessageProps = {
    reason: ContactNameError;
};

export const ContactNameErrorMessage = ({ reason }: ContactNameErrorMessageProps) => {
    switch (reason) {
        case 'Empty':
            return 'Enter a name.';
        case 'TooLong':
            return `Use ${MAX_CONTACT_NAME_LENGTH} characters at most.`;
        case 'NotPlainAscii':
            return 'Use only English letters, digits, spaces and punctuation.';
        case 'SurroundingSpace':
            return 'Remove the space at the start or the end.';
        default:
            return exhaustive(reason);
    }
};
