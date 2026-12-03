import { isHex } from '@trezor/utils';
import { z } from '@trezor/zod';

import { validationError } from './signVerifyValidation';

export const MAX_LENGTH_MESSAGE = 1024;

/** The message text together with its Hex switch, as the message field edits it. */
export type SignVerifyMessageValue = {
    text: string;
    hex: boolean;
};

/** Submits the message text and its Hex switch as the separate `message` and `hex` the device takes. */
export const flattenMessage = <TValues extends { message: SignVerifyMessageValue }>({
    message: { text, hex },
    ...values
}: TValues) => ({ ...values, message: text, hex });

/** The message text and its Hex switch; its errors belong to the message field. */
export const messageSchema = z
    .object({ text: z.string(), hex: z.boolean() })
    .refine(({ text }) => text !== '', validationError('required'))
    .refine(({ text }) => text.length <= MAX_LENGTH_MESSAGE, validationError('tooLong'))
    .refine(
        ({ text, hex }) =>
            !hex || text === '' || isHex(text, { prefix: 'optional', allowEmpty: false }),
        validationError('invalidHex'),
    );
