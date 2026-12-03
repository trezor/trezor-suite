import { type FunctionComponent } from 'react';
import { Controller, type FieldError, useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import { Translation, type TranslationKey } from '@suite/intl';
import {
    SignVerifyAddressInput,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
} from '@suite/sign-verify';
import {
    type SignVerifyMessageValue,
    type SignVerifyValidationError,
    createAddressSchema,
    flattenMessage,
    messageSchema,
    requiredStringSchema,
} from '@suite-common/sign-verify';
import { type EthereumVerifyDep, ethereumValidator } from '@trezor/network-ethereum-suite-common';
import {
    type EthereumLikeAddress,
    type EthereumNetworkSymbol,
} from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { z } from '@trezor/zod';

type EthereumVerifyValues = {
    address: string;
    message: SignVerifyMessageValue;
    signature: string;
};

const DEFAULT_VALUES: EthereumVerifyValues = {
    address: '',
    message: { text: '', hex: false },
    signature: '',
};

const createEthereumVerifySchema = (networkSymbol: EthereumNetworkSymbol) =>
    z
        .object({
            address: createAddressSchema((value): value is EthereumLikeAddress =>
                ethereumValidator.isAddressValid(networkSymbol, value),
            ),
            message: messageSchema,
            signature: requiredStringSchema,
        })
        .transform(flattenMessage);

type EthereumVerifyOutput = z.output<ReturnType<typeof createEthereumVerifySchema>>;

const getErrorKey = (error: SignVerifyValidationError): TranslationKey => {
    switch (error) {
        case 'required':
            return 'TR_REQUIRED_FIELD';
        case 'tooLong':
            return 'TR_TOO_LONG';
        case 'invalidHex':
            return 'DATA_NOT_VALID_HEX';
        case 'invalidAddress':
            return 'TR_ADD_TOKEN_ADDRESS_NOT_VALID';
        case 'invalidSignature':
            return 'TR_SIGNATURE_NOT_VALID';
    }
};

// The form library hands back the code the schema reported as the field's message.
const renderError = (error?: FieldError) =>
    error && <Translation id={getErrorKey(error.message as SignVerifyValidationError)} />;

export type EthereumVerifyComponentDeps = EthereumVerifyDep;

export type EthereumVerifyComponent = FunctionComponent<SignVerifyProps<EthereumNetworkSymbol>>;

export const createEthereumVerifyComponent =
    (deps: EthereumVerifyComponentDeps): EthereumVerifyComponent =>
    ({ networkSymbol, device }) => {
        const form = useForm<EthereumVerifyValues, unknown, EthereumVerifyOutput>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver: zodResolver(createEthereumVerifySchema(networkSymbol)),
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting, isSubmitted, errors } = form.formState;
        // Cancelling on the device leaves the form as it was: nothing failed to verify.
        const hasFailedVerification =
            errors.root !== undefined && errors.root.type !== 'DeviceCancelled';

        const verify = async (values: EthereumVerifyOutput) => {
            const result = await deps.ethereumVerify({ networkSymbol, device }, values);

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
                            error={renderError(fieldState.error)}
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
                            error={renderError(fieldState.error)}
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
                            error={renderError(fieldState.error)}
                            page="verify"
                            isCompleted={isSubmitSuccessful}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                />
            </SignVerifyForm>
        );
    };
