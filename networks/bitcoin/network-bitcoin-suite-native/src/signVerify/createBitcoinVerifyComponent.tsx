import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import {
    type SignVerifyMessageValue,
    createAddressSchema,
    createSignatureSchema,
    flattenMessage,
    messageSchema,
} from '@suite-common/sign-verify';
import {
    SignVerifyAddressInput,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    type WaitForDevice,
    getSignVerifyErrorKey,
} from '@suite-native/sign-verify';
import {
    type BitcoinVerifyDep,
    bitcoinValidator,
    isBitcoinLikeSignature,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinLikeAddress, type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';
import { z } from '@trezor/zod';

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

// The form keeps the typed strings, the submitted values are the validated Bitcoin types.
const createBitcoinVerifySchema = (networkSymbol: BitcoinNetworkSymbol) =>
    z
        .object({
            address: createAddressSchema((value): value is BitcoinLikeAddress =>
                bitcoinValidator.isAddressValid(networkSymbol, value),
            ),
            message: messageSchema,
            signature: createSignatureSchema(isBitcoinLikeSignature),
        })
        .transform(flattenMessage);

type BitcoinVerifyOutput = z.output<ReturnType<typeof createBitcoinVerifySchema>>;

export type BitcoinVerifyComponentDeps = BitcoinVerifyDep & SignVerifyReporterDep;

export type BitcoinVerifyComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinVerifyComponent =
    (deps: BitcoinVerifyComponentDeps): BitcoinVerifyComponent =>
    ({ networkSymbol }) => {
        const form = useForm<BitcoinVerifyValues, unknown, BitcoinVerifyOutput>({
            mode: 'onSubmit',
            reValidateMode: 'onChange',
            resolver: zodResolver(createBitcoinVerifySchema(networkSymbol)),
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
                    { networkSymbol, hex: values.hex },
                    readyDevice,
                );
                form.setError('root', { type: readyDevice.error.type });

                return;
            }

            const result = await deps.bitcoinVerify(
                { networkSymbol, device: readyDevice.payload },
                values,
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
                            error={getSignVerifyErrorKey(fieldState.error)}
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
                            error={getSignVerifyErrorKey(fieldState.error)}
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
                            error={getSignVerifyErrorKey(fieldState.error)}
                            page="verify"
                            isCompleted={isSubmitSuccessful}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                />
            </SignVerifyForm>
        );
    };
