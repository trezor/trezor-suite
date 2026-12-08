import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { object } from '@evolu/common';

import { Message, Signature, createAddress } from '@suite-common/sign-verify';
import {
    SignVerifyAddressInput,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    type WaitForDevice,
    defaultAddressErrorRenderers,
    defaultMessageErrorRenderers,
    defaultSignatureErrorRenderers,
} from '@suite-native/sign-verify';
import { createFormValidation } from '@trezor/form-validation-rhf';
import { type EthereumVerifyDep, ethereumValidator } from '@trezor/network-ethereum-suite-common';
import {
    type EthereumLikeAddress,
    type EthereumNetworkSymbol,
} from '@trezor/network-ethereum-types';
import type { SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';

const createEthereumVerifySchema = (networkSymbol: EthereumNetworkSymbol) =>
    object({
        address: createAddress((value): value is EthereumLikeAddress =>
            ethereumValidator.isAddressValid(networkSymbol, value),
        ),
        message: Message,
        signature: Signature,
    });

type EthereumVerifyInput = ReturnType<typeof createEthereumVerifySchema>['Input'];
type EthereumVerifyOutput = ReturnType<typeof createEthereumVerifySchema>['Output'];

const DEFAULT_VALUES: EthereumVerifyInput = {
    address: '',
    message: { text: '', hex: false },
    signature: '',
};

const createEthereumVerifyValidation = (networkSymbol: EthereumNetworkSymbol) =>
    createFormValidation(createEthereumVerifySchema(networkSymbol), {
        address: defaultAddressErrorRenderers,
        message: defaultMessageErrorRenderers,
        signature: defaultSignatureErrorRenderers,
    });

export type EthereumVerifyComponentDeps = EthereumVerifyDep & SignVerifyReporterDep;

export type EthereumVerifyComponent = FunctionComponent<SignVerifyProps<EthereumNetworkSymbol>>;

export const createEthereumVerifyComponent =
    (deps: EthereumVerifyComponentDeps): EthereumVerifyComponent =>
    ({ networkSymbol }) => {
        const { resolver, renderError } = createEthereumVerifyValidation(networkSymbol);

        const form = useForm<EthereumVerifyInput, unknown, EthereumVerifyOutput>({
            mode: 'onSubmit',
            reValidateMode: 'onChange',
            resolver,
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting, errors } = form.formState;
        // Cancelling on the device leaves the form as it was: nothing failed to verify.
        const hasFailedVerification =
            errors.root !== undefined && errors.root.type !== 'DeviceCancelled';

        const verify = async (values: EthereumVerifyOutput, waitForDevice: WaitForDevice) => {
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

            const result = await deps.ethereumVerify(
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
