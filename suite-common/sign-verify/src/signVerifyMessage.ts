import { Boolean, String, createType, err, object, ok } from '@evolu/common';

import { isHex } from '@trezor/utils';

export const MAX_LENGTH_MESSAGE = 1024;

/** The message text together with its Hex switch, as the message field edits it. */
export type SignVerifyMessageValue = {
    text: string;
    hex: boolean;
};

const RequiredMessage = createType(
    'MessageRequired',
    object({ text: String, hex: Boolean }),
    value => (value.text !== '' ? ok(value) : err({ type: 'MessageRequired' as const, value })),
    () => 'The message is empty.',
);

const ShortMessage = createType(
    'MessageTooLong',
    RequiredMessage,
    value =>
        value.text.length <= MAX_LENGTH_MESSAGE
            ? ok(value)
            : err({ type: 'MessageTooLong' as const, value }),
    () => 'The message is too long.',
);

/** The message text and its Hex switch; its errors belong to the message field. */
export const Message = createType(
    'MessageNotHex',
    ShortMessage,
    value =>
        !value.hex || isHex(value.text, { prefix: 'optional', allowEmpty: false })
            ? ok(value)
            : err({ type: 'MessageNotHex' as const, value }),
    () => 'The message is not valid hex.',
);
