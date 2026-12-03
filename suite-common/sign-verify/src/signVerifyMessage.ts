import { isHex } from '@trezor/utils';
import { typed, withChecks, z } from '@trezor/zod';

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
export const messageSchema = withChecks(z.object({ text: z.string(), hex: z.boolean() }), {
    required: ({ text }) => text !== '',
    tooLong: ({ text }) => text.length <= MAX_LENGTH_MESSAGE,
    invalidHex: ({ text, hex }) =>
        !hex || text === '' || isHex(text, { prefix: 'optional', allowEmpty: false }),
});

/** `messageSchema` with typed errors. */
export const typedMessageSchema = typed
    .object({ text: typed.string(), hex: typed.of(z.boolean()) })
    .check('required', ({ text }) => text !== '')
    .check('tooLong', ({ text }) => text.length <= MAX_LENGTH_MESSAGE)
    .check(
        'invalidHex',
        ({ text, hex }) =>
            !hex || text === '' || isHex(text, { prefix: 'optional', allowEmpty: false }),
    );
