import { type FunctionComponent, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import { Translation } from '@suite/intl';
import {
    SignVerifyAddressInput,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
} from '@suite/sign-verify';
import {
    MAX_LENGTH_SIGNATURE,
    type SignVerifyMessageValue,
    flattenMessage,
    typedMessageSchema,
} from '@suite-common/sign-verify';
import {
    type BitcoinVerifyDep,
    bitcoinValidator,
    isBitcoinLikeSignature,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinLikeAddress, type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { type TypedErrorMessages, createErrorRenderer, typed, type z } from '@trezor/zod';

type BitcoinVerifyValues = {
    address: string;
    message: SignVerifyMessageValue;
    signature: string;
};

const DEFAULT_VALUES: BitcoinVerifyValues = {
    address: '',
    message: { text: '', hex: false },
    signature: '',
};

const createBitcoinVerifySchema = (networkSymbol: BitcoinNetworkSymbol) =>
    typed.object({
        address: typed
            .string()
            .min(1, 'required')
            .check('invalidAddress', (value): value is BitcoinLikeAddress =>
                bitcoinValidator.isAddressValid(networkSymbol, value),
            ),
        message: typedMessageSchema,
        signature: typed
            .string()
            .min(1, 'required')
            .max(MAX_LENGTH_SIGNATURE, 'tooLong')
            .check('invalidSignature', isBitcoinLikeSignature),
    });

type BitcoinVerifySchema = ReturnType<typeof createBitcoinVerifySchema>;

// The form keeps the typed strings, the submitted values are the validated Bitcoin types.
type BitcoinVerifyOutput = ReturnType<
    typeof flattenMessage<z.output<BitcoinVerifySchema['schema']>>
>;

const errorMessages: TypedErrorMessages<BitcoinVerifySchema, ReactNode> = {
    address: {
        required: () => <Translation id="TR_REQUIRED_FIELD" />,
        invalidAddress: () => <Translation id="TR_ADD_TOKEN_ADDRESS_NOT_VALID" />,
    },
    message: {
        required: () => <Translation id="TR_REQUIRED_FIELD" />,
        tooLong: () => <Translation id="TR_TOO_LONG" />,
        invalidHex: () => <Translation id="DATA_NOT_VALID_HEX" />,
    },
    signature: {
        required: () => <Translation id="TR_REQUIRED_FIELD" />,
        tooLong: ({ max }) => <Translation id="TR_LABEL_ERROR_LENGTH" values={{ length: max }} />,
        invalidSignature: () => <Translation id="TR_SIGNATURE_NOT_VALID" />,
    },
};

export type BitcoinVerifyComponentDeps = BitcoinVerifyDep;

export type BitcoinVerifyComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinVerifyComponent =
    (deps: BitcoinVerifyComponentDeps): BitcoinVerifyComponent =>
    ({ networkSymbol, device }) => {
        const verifySchema = createBitcoinVerifySchema(networkSymbol);
        const renderError = createErrorRenderer(verifySchema, errorMessages);
        const form = useForm<BitcoinVerifyValues, unknown, BitcoinVerifyOutput>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver: zodResolver(verifySchema.schema.transform(flattenMessage)),
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting, isSubmitted, errors } = form.formState;
        // Cancelling on the device leaves the form as it was: nothing failed to verify.
        const hasFailedVerification =
            errors.root !== undefined && errors.root.type !== 'DeviceCancelled';

        const verify = async (values: BitcoinVerifyOutput) => {
            if (device === undefined) {
                return;
            }

            const result = await deps.bitcoinVerify({ networkSymbol, device }, values);

            if (!result.success) {
                // The root error keeps the submit from counting as successful and marks a failed
                // verification; editing a value leaves it.
                form.setError('root', { type: result.error.type });
            }
        };

        // A typed message is checked right away, so its length and hex validity show while typing.
        const checkTypedMessage = (text: string) => {
            if (text !== '') {
                form.trigger('message');
            } else if (!isSubmitted) {
                // Deleting the message drops its error; the empty field is reported on blur or submit.
                form.clearErrors('message');
            }
        };

        return (
            <SignVerifyForm
                isDeviceReady={device !== undefined}
                page="verify"
                isCompleted={isSubmitSuccessful}
                hasFailedVerification={hasFailedVerification}
                isSubmitting={isSubmitting}
                onSubmit={form.handleSubmit(verify)}
                onClear={() => form.reset()}
            >
                <Controller
                    control={form.control}
                    name="address"
                    render={({ field, fieldState }) => (
                        <SignVerifyAddressInput
                            {...field}
                            onChange={value => {
                                form.clearErrors('root');
                                field.onChange(value);
                            }}
                            error={renderError('address', fieldState.error)}
                            isCompleted={isSubmitSuccessful}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                />
                <Controller
                    control={form.control}
                    name="message"
                    render={({ field, fieldState }) => (
                        <SignVerifyMessage
                            {...field}
                            onChange={message => {
                                form.clearErrors('root');
                                field.onChange(message);
                                checkTypedMessage(message.text);
                            }}
                            error={renderError('message', fieldState.error)}
                            isCompleted={isSubmitSuccessful}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                />
                <Controller
                    control={form.control}
                    name="signature"
                    render={({ field, fieldState }) => (
                        <SignVerifySignature
                            {...field}
                            onChange={value => {
                                form.clearErrors('root');
                                field.onChange(value);
                            }}
                            error={renderError('signature', fieldState.error)}
                            page="verify"
                            isCompleted={isSubmitSuccessful}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                />
            </SignVerifyForm>
        );
    };
