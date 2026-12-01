import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import {
    SignVerifyAddressInput,
    SignVerifyForm,
    SignVerifyMessage,
    type SignVerifyMessageValue,
    type SignVerifyPage,
    SignVerifySignature,
    createAddressSchema,
    messageSchema,
    requiredStringSchema,
} from '@suite/sign-verify';
import { type SignVerifyReporterDep, getReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type VerifyEthereumMessageDep,
    ethereumValidator,
} from '@trezor/network-ethereum-suite-common';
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
    z.object({
        address: createAddressSchema((value): value is EthereumLikeAddress =>
            ethereumValidator.isAddressValid(networkSymbol, value),
        ),
        message: messageSchema,
        signature: requiredStringSchema,
    });

export type EthereumVerifyComponentDeps = VerifyEthereumMessageDep & SignVerifyReporterDep;

type EthereumVerifyComponentProps = SignVerifyProps<EthereumNetworkSymbol> & {
    onPageChange: (page: SignVerifyPage) => void;
};

export type EthereumVerifyComponent = FunctionComponent<EthereumVerifyComponentProps>;

export const createEthereumVerifyComponent =
    (deps: EthereumVerifyComponentDeps): EthereumVerifyComponent =>
    ({ networkSymbol, onPageChange }) => {
        const form = useForm<EthereumVerifyValues>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver: zodResolver(createEthereumVerifySchema(networkSymbol)),
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting, isSubmitted, errors } = form.formState;
        // Cancelling on the device leaves the form as it was: nothing failed to verify.
        const hasFailedVerification =
            errors.root !== undefined && errors.root.type !== 'DeviceCancelled';

        const verify = async (
            { address, message: { text: message, hex }, signature }: EthereumVerifyValues,
            device: TrezorDevice | undefined,
        ) => {
            const readyDevice = getReadyDevice(device, 'verifyMessage');
            const result = readyDevice.success
                ? await deps.verifyEthereumMessage({
                      device: readyDevice.payload,
                      address,
                      message,
                      signature,
                      hex,
                  })
                : readyDevice;
            deps.signVerifyReporter.reportVerify({ symbol: networkSymbol, hex }, result);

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
                onPageChange={onPageChange}
                isCompleted={isSubmitSuccessful}
                hasFailedVerification={hasFailedVerification}
                isSubmitting={isSubmitting}
                getSubmitHandler={device => form.handleSubmit(values => verify(values, device))}
                onClear={() => form.reset()}
            >
                <Controller
                    control={form.control}
                    name="address"
                    render={({ field, fieldState }) => (
                        <SignVerifyAddressInput
                            value={field.value}
                            onChange={value => {
                                form.clearErrors('root');
                                field.onChange(value);
                            }}
                            onBlur={field.onBlur}
                            error={fieldState.error?.message}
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
                            value={field.value}
                            onChange={message => {
                                form.clearErrors('root');
                                field.onChange(message);
                                checkTypedMessage(message.text);
                            }}
                            onBlur={field.onBlur}
                            error={fieldState.error?.message}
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
                            value={field.value}
                            onChange={value => {
                                form.clearErrors('root');
                                field.onChange(value);
                            }}
                            onBlur={field.onBlur}
                            error={fieldState.error?.message}
                            page="verify"
                            isCompleted={isSubmitSuccessful}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                />
            </SignVerifyForm>
        );
    };
