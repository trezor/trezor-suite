import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    type SignVerifyMessageValue,
    type SignVerifyPage,
    SignVerifySignature,
    messageSchema,
} from '@suite/sign-verify';
import {
    type SignAddressGroup,
    type SignVerifyReporterDep,
    getReadyDevice,
} from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type SignEthereumMessageDep } from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { z } from '@trezor/zod';

type EthereumSignValues = {
    path: string;
    message: SignVerifyMessageValue;
    signature: string;
};

const ethereumSignSchema = z.object({
    path: z.string(),
    message: messageSchema,
    signature: z.string(),
});

export type EthereumSignComponentDeps = SignEthereumMessageDep & SignVerifyReporterDep;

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

        const form = useForm<EthereumSignValues>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver: zodResolver(ethereumSignSchema),
            defaultValues: { path: account.path, message: { text: '', hex: false }, signature: '' },
        });

        const { isSubmitSuccessful, isSubmitting, isSubmitted } = form.formState;

        const sign = async (
            { message: { text: message, hex } }: EthereumSignValues,
            device: TrezorDevice | undefined,
        ) => {
            const readyDevice = getReadyDevice(device, 'signMessage');
            const result = readyDevice.success
                ? await deps.signEthereumMessage({
                      device: readyDevice.payload,
                      path: account.path,
                      message,
                      hex,
                  })
                : readyDevice;
            deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex }, result);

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
                page="sign"
                onPageChange={onPageChange}
                isCompleted={isSubmitSuccessful}
                isSubmitting={isSubmitting}
                getSubmitHandler={device => form.handleSubmit(values => sign(values, device))}
                onClear={() => form.reset()}
            >
                <Controller
                    control={form.control}
                    name="path"
                    render={({ field, fieldState }) => (
                        <SignVerifyAddressSelect
                            value={field.value}
                            onChange={path => {
                                // Before the first submit the form validates only on blur, so
                                // picking an address would otherwise keep the empty picker's error.
                                form.clearErrors('path');
                                field.onChange(path);
                            }}
                            onBlur={field.onBlur}
                            error={fieldState.error?.message}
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
                            value={field.value}
                            onChange={message => {
                                field.onChange(message);
                                checkTypedMessage(message.text);
                            }}
                            onBlur={field.onBlur}
                            error={fieldState.error?.message}
                            isCompleted={isSubmitSuccessful}
                        />
                    )}
                />
                <Controller
                    control={form.control}
                    name="signature"
                    render={({ field }) => (
                        <SignVerifySignature
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            page="sign"
                            isCompleted={isSubmitSuccessful}
                        />
                    )}
                />
            </SignVerifyForm>
        );
    };
