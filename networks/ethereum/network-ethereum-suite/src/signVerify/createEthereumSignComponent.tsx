import { type FunctionComponent } from 'react';
import { Controller, type FieldError, useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import { Translation, type TranslationKey } from '@suite/intl';
import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
} from '@suite/sign-verify';
import {
    type SignAddressGroup,
    type SignVerifyMessageValue,
    flattenMessage,
    messageSchema,
} from '@suite-common/sign-verify';
import { type EthereumSignDep } from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { type InferShapeErrors, z } from '@trezor/zod';

type EthereumSignValues = {
    path: string;
    message: SignVerifyMessageValue;
    signature: string;
};

const ethereumSignFields = {
    path: z.string(),
    message: messageSchema,
    signature: z.string(),
};

const ethereumSignSchema = z.object(ethereumSignFields).transform(flattenMessage);

type EthereumSignOutput = z.output<typeof ethereumSignSchema>;

type EthereumSignError = InferShapeErrors<typeof ethereumSignFields>;

const getErrorKey = (error: EthereumSignError): TranslationKey => {
    switch (error) {
        case 'required':
            return 'TR_REQUIRED_FIELD';
        case 'tooLong':
            return 'TR_TOO_LONG';
        case 'invalidHex':
            return 'DATA_NOT_VALID_HEX';
    }
};

// The form library hands back the code the schema reported as the field's message.
const renderError = (error?: FieldError) =>
    error && <Translation id={getErrorKey(error.message as EthereumSignError)} />;

export type EthereumSignComponentDeps = EthereumSignDep;

export type EthereumSignComponent = FunctionComponent<SignVerifyProps<EthereumNetworkSymbol>>;

export const createEthereumSignComponent =
    (deps: EthereumSignComponentDeps): EthereumSignComponent =>
    ({ networkSymbol, account, device }) => {
        // Ethereum signs with the account itself, it has no address list.
        const addressGroups: SignAddressGroup[] = [
            { addresses: [{ path: account.path, address: account.descriptor }] },
        ];

        const form = useForm<EthereumSignValues, unknown, EthereumSignOutput>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver: zodResolver(ethereumSignSchema),
            defaultValues: { path: account.path, message: { text: '', hex: false }, signature: '' },
        });

        const { isSubmitSuccessful, isSubmitting, isSubmitted } = form.formState;

        const sign = async (values: EthereumSignOutput) => {
            if (device === undefined) {
                return;
            }

            const result = await deps.ethereumSign({ networkSymbol, device }, values);

            if (!result.success) {
                // The root error keeps the cancelled or failed signing from counting as a
                // successful submit.
                form.setError('root', { type: result.error.type });

                return;
            }
            form.setValue('signature', result.payload.signature);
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
                page="sign"
                isCompleted={isSubmitSuccessful}
                isSubmitting={isSubmitting}
                onSubmit={form.handleSubmit(sign)}
                onClear={() => form.reset()}
            >
                <Controller
                    control={form.control}
                    name="path"
                    render={({ field, fieldState }) => (
                        <SignVerifyAddressSelect
                            {...field}
                            onChange={path => {
                                // Before the first submit the form validates only on blur, so
                                // picking an address would otherwise keep the empty picker's error.
                                form.clearErrors('path');
                                field.onChange(path);
                            }}
                            error={renderError(fieldState.error)}
                            addressGroups={addressGroups}
                            isFixed
                            isCompleted={isSubmitSuccessful}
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
                                field.onChange(message);
                                checkTypedMessage(message.text);
                            }}
                            error={renderError(fieldState.error)}
                            isCompleted={isSubmitSuccessful}
                        />
                    )}
                />
                <Controller
                    control={form.control}
                    name="signature"
                    render={({ field }) => (
                        <SignVerifySignature
                            {...field}
                            page="sign"
                            isCompleted={isSubmitSuccessful}
                        />
                    )}
                />
            </SignVerifyForm>
        );
    };
