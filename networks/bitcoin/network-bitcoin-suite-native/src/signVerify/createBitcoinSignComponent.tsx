import { type FunctionComponent } from 'react';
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
    defaultFormatErrorRenderers,
    defaultMessageErrorRenderers,
} from '@suite-native/sign-verify';
import { createOneOf } from '@trezor/form-validation';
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
import { EvoluField, createEvoluForm, submitMeta } from '@trezor/tanstack-form';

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

const bitcoinSignForm = createEvoluForm(bitcoinSignSchema, {
    path: { BitcoinLikeDerivationPath: defaultAddressSelectErrorRenderers.Path },
    message: defaultMessageErrorRenderers,
    signature: {},
    format: defaultFormatErrorRenderers,
});

export type BitcoinSignComponentDeps = BitcoinSignDep & SignVerifyReporterDep;

export type BitcoinSignComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinSignComponent =
    (deps: BitcoinSignComponentDeps): BitcoinSignComponent =>
    ({ networkSymbol, account }) => {
        const addressGroups = useSelector((state: SignAddressesRootState) =>
            selectAccountSignAddresses(state, account),
        );

        const formats = getBitcoinSignatureFormats(networkSymbol, account.accountType);

        const form = bitcoinSignForm.useForm({
            defaultValues: DEFAULT_VALUES,
            mode: 'submit',
            reValidateMode: 'change',
            onSubmitMeta: submitMeta<WaitForDevice>(),
            onSubmit: async ({ value, meta: waitForDevice, setFieldValue }) => {
                if (waitForDevice === undefined) {
                    return { type: 'DeviceCancelled' as const };
                }

                const readyDevice = await waitForDevice();

                if (readyDevice === null) {
                    // Backing out of the device prompt leaves the form as it was.
                    return { type: 'DeviceCancelled' as const };
                }

                if (!readyDevice.success) {
                    deps.signVerifyReporter.reportSign(
                        {
                            networkSymbol,
                            hex: value.message.hex,
                            signatureFormat: formats.length > 1 ? value.format : undefined,
                        },
                        readyDevice,
                    );

                    return readyDevice.error;
                }

                const result = await deps.bitcoinSign(
                    {
                        networkSymbol,
                        accountType: account.accountType,
                        device: readyDevice.payload,
                    },
                    {
                        path: value.path,
                        message: value.message.text,
                        hex: value.message.hex,
                        format: value.format,
                    },
                );

                if (!result.success) {
                    return result.error;
                }

                setFieldValue('signature', result.payload.signature);
            },
        });

        return (
            <SignVerifyForm
                page="sign"
                isCompleted={form.isSubmitSuccessful}
                isSubmitting={form.isSubmitting}
                getSubmitHandler={waitForDevice => () => form.handleSubmit(waitForDevice)}
                onClear={form.reset}
            >
                {formats.length > 1 && (
                    <EvoluField form={form} name="format">
                        {field => (
                            <BitcoinSignVerifyFormat
                                value={field.value}
                                onChange={field.onChange}
                                formats={formats}
                                isCompleted={form.isSubmitSuccessful}
                            />
                        )}
                    </EvoluField>
                )}
                <EvoluField form={form} name="path">
                    {field => (
                        <SignVerifyAddressSelect
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            error={field.renderError()}
                            addressGroups={addressGroups}
                            isCompleted={form.isSubmitSuccessful}
                        />
                    )}
                </EvoluField>
                <EvoluField form={form} name="message">
                    {field => (
                        <SignVerifyMessage
                            value={field.value}
                            onBlur={field.onBlur}
                            onChange={message => {
                                const didToggleHex = message.hex !== field.value.hex;
                                field.onChange(message);
                                // Switching Hex rechecks a typed message at once.
                                if (didToggleHex && message.text !== '') {
                                    field.validate();
                                }
                            }}
                            error={field.renderError()}
                            page="sign"
                            isCompleted={form.isSubmitSuccessful}
                        />
                    )}
                </EvoluField>
                <EvoluField form={form} name="signature">
                    {field => (
                        <SignVerifySignature
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            page="sign"
                            isCompleted={form.isSubmitSuccessful}
                        />
                    )}
                </EvoluField>
            </SignVerifyForm>
        );
    };
