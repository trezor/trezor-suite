import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { String, object } from '@evolu/common';

import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    defaultMessageErrorRenderers,
} from '@suite/sign-verify';
import { Message, type SignAddressGroup } from '@suite-common/sign-verify';
import { createFormValidation } from '@trezor/form-validation-rhf';
import { type EthereumSignDep } from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

const ethereumSignSchema = object({
    path: String,
    message: Message,
    signature: String,
});

type EthereumSignInput = typeof ethereumSignSchema.Input;
type EthereumSignOutput = typeof ethereumSignSchema.Output;

const { resolver, renderError } = createFormValidation(ethereumSignSchema, {
    path: {},
    message: defaultMessageErrorRenderers,
    signature: {},
});

export type EthereumSignComponentDeps = EthereumSignDep;

export type EthereumSignComponent = FunctionComponent<SignVerifyProps<EthereumNetworkSymbol>>;

export const createEthereumSignComponent =
    (deps: EthereumSignComponentDeps): EthereumSignComponent =>
    ({ networkSymbol, account, device }) => {
        // Ethereum signs with the account itself, it has no address list.
        const addressGroups: SignAddressGroup[] = [
            { addresses: [{ path: account.path, address: account.descriptor }] },
        ];

        const form = useForm<EthereumSignInput, unknown, EthereumSignOutput>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver,
            defaultValues: { path: account.path, message: { text: '', hex: false }, signature: '' },
        });

        const { isSubmitSuccessful, isSubmitting, isSubmitted } = form.formState;

        const sign = async (values: EthereumSignOutput) => {
            if (device === undefined) {
                // A plain return would count as a successful submit and show the form as completed.
                form.setError('root', { type: 'DeviceCancelled' });

                return;
            }

            const result = await deps.ethereumSign(
                { networkSymbol, device },
                {
                    path: values.path,
                    message: values.message.text,
                    hex: values.message.hex,
                },
            );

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
                    render={({ field }) => (
                        <SignVerifyAddressSelect
                            {...field}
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
                            error={renderError(field.name, fieldState.error)}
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
