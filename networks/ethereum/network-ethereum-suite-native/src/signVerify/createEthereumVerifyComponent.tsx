import { type FunctionComponent } from 'react';
import { Controller, type FieldError, useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import {
    type SignVerifyMessageValue,
    createAddressSchema,
    flattenMessage,
    messageSchema,
    signatureSchema,
} from '@suite-common/sign-verify';
import { type TxKeyPath } from '@suite-native/intl';
import {
    SignVerifyAddressInput,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    type WaitForDevice,
} from '@suite-native/sign-verify';
import { type EthereumVerifyDep, ethereumValidator } from '@trezor/network-ethereum-suite-common';
import {
    type EthereumLikeAddress,
    type EthereumNetworkSymbol,
} from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';
import { type InferShapeErrors, z } from '@trezor/zod';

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

const createEthereumVerifyFields = (networkSymbol: EthereumNetworkSymbol) => ({
    address: createAddressSchema((value): value is EthereumLikeAddress =>
        ethereumValidator.isAddressValid(networkSymbol, value),
    ),
    message: messageSchema,
    signature: signatureSchema,
});

// The form keeps the typed strings, the submitted values are the validated Ethereum types.
const createEthereumVerifySchema = (networkSymbol: EthereumNetworkSymbol) =>
    z.object(createEthereumVerifyFields(networkSymbol)).transform(flattenMessage);

type EthereumVerifyOutput = z.output<ReturnType<typeof createEthereumVerifySchema>>;

type EthereumVerifyError = InferShapeErrors<ReturnType<typeof createEthereumVerifyFields>>;

const getErrorKey = (error: EthereumVerifyError): TxKeyPath => {
    switch (error) {
        case 'required':
            return 'forms.errors.mixed.required';
        case 'tooLong':
            return 'forms.errors.string.max';
        case 'invalidHex':
            return 'signAndVerify.hex.invalid';
        case 'invalidAddress':
            return 'signAndVerify.address.invalid';
    }
};

// The form library hands back the code the schema reported as the field's message.
const toErrorKey = (error?: FieldError) =>
    error && getErrorKey(error.message as EthereumVerifyError);

export type EthereumVerifyComponentDeps = EthereumVerifyDep;

export type EthereumVerifyComponent = FunctionComponent<SignVerifyProps<EthereumNetworkSymbol>>;

export const createEthereumVerifyComponent =
    (deps: EthereumVerifyComponentDeps): EthereumVerifyComponent =>
    ({ networkSymbol }) => {
        const form = useForm<EthereumVerifyValues, unknown, EthereumVerifyOutput>({
            mode: 'onSubmit',
            reValidateMode: 'onChange',
            resolver: zodResolver(createEthereumVerifySchema(networkSymbol)),
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting, errors } = form.formState;
        // Cancelling on the device leaves the form as it was: nothing failed to verify.
        const hasFailedVerification =
            errors.root !== undefined && errors.root.type !== 'DeviceCancelled';

        const verify = async (values: EthereumVerifyOutput, waitForDevice: WaitForDevice) => {
            const device = await waitForDevice();

            if (device === null) {
                // Without a ready device nothing is called and the form stays as it was.
                form.setError('root', { type: 'DeviceCancelled' });

                return;
            }

            const result = await deps.ethereumVerify({ networkSymbol, device }, values);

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
                            error={toErrorKey(fieldState.error)}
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
                            error={toErrorKey(fieldState.error)}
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
                            error={toErrorKey(fieldState.error)}
                            page="verify"
                            isCompleted={isSubmitSuccessful}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                />
            </SignVerifyForm>
        );
    };
