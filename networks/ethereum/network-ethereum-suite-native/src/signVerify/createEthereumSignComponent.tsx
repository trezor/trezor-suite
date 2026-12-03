import { type FunctionComponent } from 'react';
import { Controller, type FieldError, useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import {
    type SignAddressGroup,
    type SignVerifyMessageValue,
    type SignVerifyValidationError,
    flattenMessage,
    messageSchema,
} from '@suite-common/sign-verify';
import { type TxKeyPath } from '@suite-native/intl';
import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    type WaitForDevice,
} from '@suite-native/sign-verify';
import { type EthereumSignDep } from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';
import { z } from '@trezor/zod';

type EthereumSignValues = {
    path: string;
    message: SignVerifyMessageValue;
    signature: string;
};

const ethereumSignSchema = z
    .object({
        path: z.string(),
        message: messageSchema,
        signature: z.string(),
    })
    .transform(flattenMessage);

type EthereumSignOutput = z.output<typeof ethereumSignSchema>;

const getErrorKey = (error: SignVerifyValidationError): TxKeyPath => {
    switch (error) {
        case 'required':
            return 'forms.errors.mixed.required';
        case 'tooLong':
            return 'forms.errors.string.max';
        case 'invalidHex':
            return 'signAndVerify.hex.invalid';
        case 'invalidAddress':
            return 'signAndVerify.address.invalid';
        case 'invalidSignature':
            return 'signAndVerify.signature.invalid';
    }
};

// The form library hands back the code the schema reported as the field's message.
const toErrorKey = (error?: FieldError) =>
    error && getErrorKey(error.message as SignVerifyValidationError);

export type EthereumSignComponentDeps = EthereumSignDep;

export type EthereumSignComponent = FunctionComponent<SignVerifyProps<EthereumNetworkSymbol>>;

export const createEthereumSignComponent =
    (deps: EthereumSignComponentDeps): EthereumSignComponent =>
    ({ networkSymbol, account }) => {
        // Ethereum signs with the account itself, it has no address list.
        const addressGroups: SignAddressGroup[] = [
            { addresses: [{ path: account.path, address: account.descriptor }] },
        ];

        const form = useForm<EthereumSignValues, unknown, EthereumSignOutput>({
            mode: 'onSubmit',
            reValidateMode: 'onChange',
            resolver: zodResolver(ethereumSignSchema),
            defaultValues: { path: account.path, message: { text: '', hex: false }, signature: '' },
        });

        const { isSubmitSuccessful, isSubmitting } = form.formState;

        const sign = async (values: EthereumSignOutput, waitForDevice: WaitForDevice) => {
            const device = await waitForDevice();

            if (device === null) {
                // Without a ready device nothing is called and the form stays as it was.
                form.setError('root', { type: 'DeviceCancelled' });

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
                    render={({ field, fieldState }) => (
                        <SignVerifyAddressSelect
                            {...field}
                            error={toErrorKey(fieldState.error)}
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
                            error={toErrorKey(fieldState.error)}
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
