import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { String, object } from '@evolu/common';

import { Message, type SignAddressGroup } from '@suite-common/sign-verify';
import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    type WaitForDevice,
    defaultMessageErrorRenderers,
} from '@suite-native/sign-verify';
import { createFormValidation } from '@trezor/form-validation-rhf';
import { type EthereumSignDep } from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type { SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';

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

export type EthereumSignComponentDeps = EthereumSignDep & SignVerifyReporterDep;

export type EthereumSignComponent = FunctionComponent<SignVerifyProps<EthereumNetworkSymbol>>;

export const createEthereumSignComponent =
    (deps: EthereumSignComponentDeps): EthereumSignComponent =>
    ({ networkSymbol, account }) => {
        // Ethereum signs with the account itself, it has no address list.
        const addressGroups: SignAddressGroup[] = [
            { addresses: [{ path: account.path, address: account.descriptor }] },
        ];

        const form = useForm<EthereumSignInput, unknown, EthereumSignOutput>({
            mode: 'onSubmit',
            reValidateMode: 'onChange',
            resolver,
            defaultValues: { path: account.path, message: { text: '', hex: false }, signature: '' },
        });

        const { isSubmitSuccessful, isSubmitting } = form.formState;

        const sign = async (values: EthereumSignOutput, waitForDevice: WaitForDevice) => {
            const readyDevice = await waitForDevice();

            if (readyDevice === null) {
                // Backing out of the device prompt leaves the form as it was.
                form.setError('root', { type: 'DeviceCancelled' });

                return;
            }

            if (!readyDevice.success) {
                deps.signVerifyReporter.reportSign(
                    { networkSymbol, hex: values.message.hex },
                    readyDevice,
                );
                form.setError('root', { type: readyDevice.error.type });

                return;
            }

            const result = await deps.ethereumSign(
                { networkSymbol, device: readyDevice.payload },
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

        return (
            <SignVerifyForm
                page="sign"
                isCompleted={isSubmitSuccessful}
                isSubmitting={isSubmitting}
                getSubmitHandler={waitForDevice =>
                    form.handleSubmit(values => sign(values, waitForDevice))
                }
                onClear={() => form.reset()}
            >
                <Controller
                    control={form.control}
                    name="path"
                    render={({ field }) => (
                        <SignVerifyAddressSelect
                            {...field}
                            addressGroups={addressGroups}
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
                                // Switching Hex rechecks a typed message at once.
                                if (message.hex !== field.value.hex && message.text !== '') {
                                    form.trigger('message');
                                }
                            }}
                            error={renderError(field.name, fieldState.error)}
                            page="sign"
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
