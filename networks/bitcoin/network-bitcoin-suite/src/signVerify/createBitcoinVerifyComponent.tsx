import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { object } from '@evolu/common';

import {
    SignVerifyAddressInput,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    defaultAddressErrorRenderers,
    defaultMessageErrorRenderers,
    defaultNetworkSignatureErrorRenderers,
} from '@suite/sign-verify';
import { Message, createAddress, createSignature } from '@suite-common/sign-verify';
import { createFormValidation } from '@trezor/form-validation';
import {
    type BitcoinVerifyDep,
    bitcoinValidator,
    isBitcoinLikeSignature,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinLikeAddress, type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

type BitcoinVerifyValues = ReturnType<typeof createBitcoinVerifySchema>['Input'];

const DEFAULT_VALUES: BitcoinVerifyValues = {
    address: '',
    message: { text: '', hex: false },
    signature: '',
};

const createBitcoinVerifySchema = (networkSymbol: BitcoinNetworkSymbol) =>
    object({
        address: createAddress((value): value is BitcoinLikeAddress =>
            bitcoinValidator.isAddressValid(networkSymbol, value),
        ),
        message: Message,
        signature: createSignature(isBitcoinLikeSignature),
    });

type BitcoinVerifyOutput = ReturnType<typeof createBitcoinVerifySchema>['Output'];

const createBitcoinVerifyValidation = (networkSymbol: BitcoinNetworkSymbol) =>
    createFormValidation(createBitcoinVerifySchema(networkSymbol), {
        address: defaultAddressErrorRenderers,
        message: defaultMessageErrorRenderers,
        signature: defaultNetworkSignatureErrorRenderers,
    });

export type BitcoinVerifyComponentDeps = BitcoinVerifyDep;

export type BitcoinVerifyComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinVerifyComponent =
    (deps: BitcoinVerifyComponentDeps): BitcoinVerifyComponent =>
    ({ networkSymbol, device }) => {
        const { resolver, renderError } = createBitcoinVerifyValidation(networkSymbol);

        const form = useForm<BitcoinVerifyValues, unknown, BitcoinVerifyOutput>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver,
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting, isSubmitted, errors } = form.formState;
        // Cancelling on the device leaves the form as it was: nothing failed to verify.
        const hasFailedVerification =
            errors.root !== undefined && errors.root.type !== 'DeviceCancelled';

        const verify = async (values: BitcoinVerifyOutput) => {
            if (device === undefined) {
                // A plain return would count as a successful submit and show the form as completed.
                form.setError('root', { type: 'DeviceCancelled' });

                return;
            }

            const result = await deps.bitcoinVerify(
                { networkSymbol, device },
                {
                    address: values.address,
                    signature: values.signature,
                    message: values.message.text,
                    hex: values.message.hex,
                },
            );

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
                            error={renderError(field.name, fieldState.error)}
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
                            error={renderError(field.name, fieldState.error)}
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
                            error={renderError(field.name, fieldState.error)}
                            page="verify"
                            isCompleted={isSubmitSuccessful}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                />
            </SignVerifyForm>
        );
    };
