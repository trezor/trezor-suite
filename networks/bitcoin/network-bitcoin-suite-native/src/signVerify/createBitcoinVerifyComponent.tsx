import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { object } from '@evolu/common';

import { Message, createAddress, createSignature } from '@suite-common/sign-verify';
import {
    SignVerifyAddressInput,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    type WaitForDevice,
    defaultAddressErrorRenderers,
    defaultMessageErrorRenderers,
    defaultNetworkSignatureErrorRenderers,
} from '@suite-native/sign-verify';
import { createFormValidation } from '@trezor/form-validation';
import {
    type BitcoinVerifyDep,
    bitcoinValidator,
    isBitcoinLikeSignature,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinLikeAddress, type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';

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

export type BitcoinVerifyComponentDeps = BitcoinVerifyDep & SignVerifyReporterDep;

export type BitcoinVerifyComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinVerifyComponent =
    (deps: BitcoinVerifyComponentDeps): BitcoinVerifyComponent =>
    ({ networkSymbol }) => {
        const { resolver, renderError } = createBitcoinVerifyValidation(networkSymbol);

        const form = useForm<BitcoinVerifyValues, unknown, BitcoinVerifyOutput>({
            mode: 'onSubmit',
            reValidateMode: 'onChange',
            resolver,
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting, errors } = form.formState;
        // Cancelling on the device leaves the form as it was: nothing failed to verify.
        const hasFailedVerification =
            errors.root !== undefined && errors.root.type !== 'DeviceCancelled';

        const verify = async (values: BitcoinVerifyOutput, waitForDevice: WaitForDevice) => {
            const readyDevice = await waitForDevice();

            if (readyDevice === null) {
                // Backing out of the device prompt leaves the form as it was.
                form.setError('root', { type: 'DeviceCancelled' });

                return;
            }

            if (!readyDevice.success) {
                deps.signVerifyReporter.reportVerify(
                    { networkSymbol, hex: values.message.hex },
                    readyDevice,
                );
                form.setError('root', { type: readyDevice.error.type });

                return;
            }

            const result = await deps.bitcoinVerify(
                { networkSymbol, device: readyDevice.payload },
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

        return (
            <SignVerifyForm
                page="verify"
                isCompleted={isSubmitSuccessful}
                hasFailedVerification={hasFailedVerification}
                isSubmitting={isSubmitting}
                getSubmitHandler={waitForDevice =>
                    form.handleSubmit(values => verify(values, waitForDevice))
                }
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
                            }}
                            error={renderError(field.name, fieldState.error)}
                            page="verify"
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
