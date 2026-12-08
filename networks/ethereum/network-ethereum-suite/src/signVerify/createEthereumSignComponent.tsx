import { type FunctionComponent, useState } from 'react';

import { String, object } from '@evolu/common';

import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    defaultMessageErrorRenderers,
} from '@suite/sign-verify';
import { Message, type SignAddressGroup } from '@suite-common/sign-verify';
import {
    clearFieldError,
    evoluFormOptions,
    renderFieldTypeError,
    useForm,
    useStore,
} from '@trezor/form-tanstack';
import { type EthereumSignDep } from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

const ethereumSignSchema = object({
    path: String,
    message: Message,
    signature: String,
});

type EthereumSignInput = typeof ethereumSignSchema.Input;

export type EthereumSignComponentDeps = EthereumSignDep;

export type EthereumSignComponent = FunctionComponent<SignVerifyProps<EthereumNetworkSymbol>>;

export const createEthereumSignComponent =
    (deps: EthereumSignComponentDeps): EthereumSignComponent =>
    ({ networkSymbol, account, device }) => {
        // Ethereum signs with the account itself, it has no address list.
        const addressGroups: SignAddressGroup[] = [
            { addresses: [{ path: account.path, address: account.descriptor }] },
        ];

        const [isCompleted, setIsCompleted] = useState(false);

        const defaultValues: EthereumSignInput = {
            path: account.path,
            message: { text: '', hex: false },
            signature: '',
        };

        const form = useForm({
            defaultValues,
            ...evoluFormOptions(ethereumSignSchema, { mode: 'blur' }),
            onSubmit: async ({ value, formApi }) => {
                if (device === undefined) return;

                const parsed = ethereumSignSchema.fromUnknown(value, { errors: 'all' });

                if (!parsed.ok) return;

                const result = await deps.ethereumSign(
                    { networkSymbol, device },
                    {
                        path: parsed.value.path,
                        message: parsed.value.message.text,
                        hex: parsed.value.message.hex,
                    },
                );

                if (!result.success) return;

                formApi.setFieldValue('signature', result.payload.signature);
                setIsCompleted(true);
            },
        });

        const isSubmitting = useStore(form.store, state => state.isSubmitting);
        const isSubmitted = useStore(form.store, state => state.submissionAttempts > 0);

        return (
            <SignVerifyForm
                isDeviceReady={device !== undefined}
                page="sign"
                isCompleted={isCompleted}
                isSubmitting={isSubmitting}
                onSubmit={event => {
                    event.preventDefault();
                    void form.handleSubmit();
                }}
                onClear={() => {
                    form.reset();
                    setIsCompleted(false);
                }}
            >
                <form.Field name="path">
                    {field => (
                        <SignVerifyAddressSelect
                            value={field.state.value}
                            onChange={field.handleChange}
                            onBlur={field.handleBlur}
                            addressGroups={addressGroups}
                            isFixed
                            isCompleted={isCompleted}
                        />
                    )}
                </form.Field>
                <form.Field name="message">
                    {field => (
                        <SignVerifyMessage
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={message => {
                                field.handleChange(message);
                                // A typed message is checked right away, so its length and hex
                                // validity show while typing.
                                if (message.text !== '') {
                                    void field.validate('submit');
                                } else if (!isSubmitted) {
                                    // Deleting the message drops its error; the empty field is
                                    // reported on blur or submit.
                                    clearFieldError(field);
                                }
                            }}
                            error={renderFieldTypeError(
                                field.state.meta.errors[0],
                                defaultMessageErrorRenderers,
                            )}
                            isCompleted={isCompleted}
                        />
                    )}
                </form.Field>
                <form.Field name="signature">
                    {field => (
                        <SignVerifySignature
                            value={field.state.value}
                            onChange={field.handleChange}
                            onBlur={field.handleBlur}
                            page="sign"
                            isCompleted={isCompleted}
                        />
                    )}
                </form.Field>
            </SignVerifyForm>
        );
    };
