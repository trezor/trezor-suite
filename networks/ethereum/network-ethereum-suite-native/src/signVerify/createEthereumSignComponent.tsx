import { type FunctionComponent, useState } from 'react';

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
import {
    evoluFormOptions,
    renderFieldTypeError,
    submitMeta,
    useForm,
    useStore,
} from '@trezor/form-tanstack';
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

export type EthereumSignComponentDeps = EthereumSignDep & SignVerifyReporterDep;

export type EthereumSignComponent = FunctionComponent<SignVerifyProps<EthereumNetworkSymbol>>;

export const createEthereumSignComponent =
    (deps: EthereumSignComponentDeps): EthereumSignComponent =>
    ({ networkSymbol, account }) => {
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
            ...evoluFormOptions(ethereumSignSchema, { mode: 'submit' }),
            onSubmitMeta: submitMeta<WaitForDevice>(),
            onSubmit: async ({ value, meta: waitForDevice, formApi }) => {
                if (waitForDevice === undefined) return;

                const parsed = ethereumSignSchema.fromUnknown(value, { errors: 'all' });

                if (!parsed.ok) return;

                const readyDevice = await waitForDevice();

                // Backing out of the device prompt leaves the form as it was.
                if (readyDevice === null) return;

                if (!readyDevice.success) {
                    deps.signVerifyReporter.reportSign(
                        { networkSymbol, hex: parsed.value.message.hex },
                        readyDevice,
                    );

                    return;
                }

                const result = await deps.ethereumSign(
                    { networkSymbol, device: readyDevice.payload },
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

        return (
            <SignVerifyForm
                page="sign"
                isCompleted={isCompleted}
                isSubmitting={isSubmitting}
                getSubmitHandler={waitForDevice => () => form.handleSubmit(waitForDevice)}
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
                                const didToggleHex = message.hex !== field.state.value.hex;
                                field.handleChange(message);
                                // Switching Hex rechecks a typed message at once.
                                if (didToggleHex && message.text !== '') {
                                    void field.validate('submit');
                                }
                            }}
                            error={renderFieldTypeError(
                                field.state.meta.errors[0],
                                defaultMessageErrorRenderers,
                            )}
                            page="sign"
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
