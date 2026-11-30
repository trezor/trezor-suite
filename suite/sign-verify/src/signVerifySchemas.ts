import { type TranslationKey } from '@suite/intl';
import { MAX_LENGTH_MESSAGE } from '@suite-common/sign-verify';
import { type SignatureFormat } from '@trezor/network-module-suite-common-types';
import { isHex } from '@trezor/utils';
import { z } from '@trezor/zod';

import { type SignVerifyValues } from './SignVerifyValues';

const REQUIRED: TranslationKey = 'TR_REQUIRED_FIELD';

// TODO: Hack: repeats every network's signature formats, like the shared SignatureFormat does.
// Remove as https://github.com/trezor/trezor-suite/issues/32472 progresses.
const SIGNATURE_FORMATS: { [Format in SignatureFormat]: Format } = {
    trezor: 'trezor',
    electrum: 'electrum',
    raw: 'raw',
    cose: 'cose',
};

const message = z.string().min(1, REQUIRED).max(MAX_LENGTH_MESSAGE, 'TR_TOO_LONG');

const isMessageHexValid = ({ message: value, hex }: SignVerifyValues) =>
    !hex || value === '' || isHex(value, { prefix: 'optional', allowEmpty: false });

const hexMessageIssue = {
    message: 'DATA_NOT_VALID_HEX' satisfies TranslationKey,
    path: ['message'],
    // The check needs the Hex switch next to the message, so it must not wait for the other fields.
    when: () => true,
};

export const signSchema: z.ZodType<SignVerifyValues, SignVerifyValues> = z
    .object({
        path: z.string().min(1, REQUIRED),
        address: z.string(),
        message,
        hex: z.boolean(),
        signature: z.string(),
        pubKey: z.string(),
        // Empty when the network offers no format choice.
        format: z.enum(SIGNATURE_FORMATS).or(z.literal('')),
    })
    .refine(isMessageHexValid, hexMessageIssue);

export const createVerifySchema = (isAddressValid: (address: string) => boolean) =>
    z
        .object({
            path: z.string(),
            address: z
                .string()
                .refine(isAddressValid, 'TR_ADD_TOKEN_ADDRESS_NOT_VALID' satisfies TranslationKey),
            message,
            hex: z.boolean(),
            signature: z.string().min(1, REQUIRED),
            pubKey: z.string(),
            format: z.string(),
        })
        .refine(isMessageHexValid, hexMessageIssue);
