import { type FunctionComponent, useState } from 'react';
import { useSelector } from 'react-redux';

import { String, object } from '@evolu/common';

import {
    Message,
    type SignAddressesRootState,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    type WaitForDevice,
    defaultAddressSelectErrorRenderers,
    defaultMessageErrorRenderers,
} from '@suite-native/sign-verify';
import {
    createOneOf,
    evoluFormOptions,
    renderFieldTypeError,
    submitMeta,
    useForm,
    useStore,
} from '@trezor/form-tanstack';
import {
    BITCOIN_DEFAULT_SIGNATURE_FORMAT,
    BITCOIN_SIGNATURE_FORMATS,
    type BitcoinSignDep,
    getBitcoinSignatureFormats,
} from '@trezor/network-bitcoin-suite-common';
import {
    BitcoinLikeDerivationPath,
    type BitcoinNetworkSymbol,
} from '@trezor/network-bitcoin-types';
import type { SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';

import { BitcoinSignVerifyFormat } from './BitcoinSignVerifyFormat';

const bitcoinSignSchema = object({
    path: BitcoinLikeDerivationPath,
    message: Message,
    signature: String,
    format: createOneOf(BITCOIN_SIGNATURE_FORMATS),
});

type BitcoinSignInput = typeof bitcoinSignSchema.Input;

const DEFAULT_VALUES: BitcoinSignInput = {
    path: '',
    message: { text: '', hex: false },
    signature: '',
    format: BITCOIN_DEFAULT_SIGNATURE_FORMAT,
};

const pathErrorRenderers = {
    BitcoinLikeDerivationPath: defaultAddressSelectErrorRenderers.Path,
};

export type BitcoinSignComponentDeps = BitcoinSignDep & SignVerifyReporterDep;

export type BitcoinSignComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinSignComponent =
    (deps: BitcoinSignComponentDeps): BitcoinSignComponent =>
    ({ networkSymbol, account }) => {
        const addressGroups = useSelector((state: SignAddressesRootState) =>
            selectAccountSignAddresses(state, account),
        );

        const formats = getBitcoinSignatureFormats(networkSymbol, account.accountType);

        const [isCompleted, setIsCompleted] = useState(false);

        const form = useForm({
            defaultValues: DEFAULT_VALUES,
            ...evoluFormOptions(bitcoinSignSchema, { mode: 'submit' }),
            onSubmitMeta: submitMeta<WaitForDevice>(),
            onSubmit: async ({ value, meta: waitForDevice, formApi }) => {
                if (waitForDevice === undefined) return;

                const parsed = bitcoinSignSchema.fromUnknown(value, { errors: 'all' });

                if (!parsed.ok) return;

                const readyDevice = await waitForDevice();

                // Backing out of the device prompt leaves the form as it was.
                if (readyDevice === null) return;

                if (!readyDevice.success) {
                    deps.signVerifyReporter.reportSign(
                        {
                            networkSymbol,
                            hex: parsed.value.message.hex,
                            signatureFormat: formats.length > 1 ? parsed.value.format : undefined,
                        },
                        readyDevice,
                    );

                    return;
                }

                const result = await deps.bitcoinSign(
                    {
                        networkSymbol,
                        accountType: account.accountType,
                        device: readyDevice.payload,
                    },
                    {
                        path: parsed.value.path,
                        message: parsed.value.message.text,
                        hex: parsed.value.message.hex,
                        format: parsed.value.format,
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
                {formats.length > 1 && (
                    <form.Field name="format">
                        {field => (
                            <BitcoinSignVerifyFormat
                                value={field.state.value}
                                onChange={field.handleChange}
                                formats={formats}
                                isCompleted={isCompleted}
                            />
                        )}
                    </form.Field>
                )}
                <form.Field name="path">
                    {field => (
                        <SignVerifyAddressSelect
                            value={field.state.value}
                            onChange={field.handleChange}
                            onBlur={field.handleBlur}
                            error={renderFieldTypeError(
                                field.state.meta.errors[0],
                                pathErrorRenderers,
                            )}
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
