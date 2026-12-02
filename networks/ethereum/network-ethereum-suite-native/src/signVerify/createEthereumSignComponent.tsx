import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import {
    type SignAddressGroup,
    type SignVerifyMessageValue,
    type SignVerifyPage,
    flattenMessage,
    messageSchema,
} from '@suite-common/sign-verify';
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

export type EthereumSignComponentDeps = EthereumSignDep;

type EthereumSignComponentProps = SignVerifyProps<EthereumNetworkSymbol> & {
    onPageChange: (page: SignVerifyPage) => void;
};

export type EthereumSignComponent = FunctionComponent<EthereumSignComponentProps>;

export const createEthereumSignComponent =
    (deps: EthereumSignComponentDeps): EthereumSignComponent =>
    ({ networkSymbol, account, onPageChange }) => {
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
                onPageChange={onPageChange}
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
                            error={fieldState.error?.message}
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
                            error={fieldState.error?.message}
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
