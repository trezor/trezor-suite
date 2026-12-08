import { type FunctionComponent } from 'react';
import { useSelector } from 'react-redux';

import { String, object } from '@evolu/common';

import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    defaultAddressSelectErrorRenderers,
    defaultFormatErrorRenderers,
    defaultMessageErrorRenderers,
} from '@suite/sign-verify';
import {
    Message,
    type SignAddressesRootState,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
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
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { EvoluField, createEvoluForm } from '@trezor/tanstack-form';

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

export type BitcoinSignComponentDeps = BitcoinSignDep;

export type BitcoinSignComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinSignComponent =
    (deps: BitcoinSignComponentDeps): BitcoinSignComponent =>
    ({ networkSymbol, account, device }) => {
        const addressGroups = useSelector((state: SignAddressesRootState) =>
            selectAccountSignAddresses(state, account),
        );

        const formats = getBitcoinSignatureFormats(networkSymbol, account.accountType);

        const form = bitcoinSignForm.useForm({
            defaultValues: DEFAULT_VALUES,
            mode: 'blur',
            reValidateMode: 'change',
            onSubmit: async ({ value, setFieldValue }) => {
                if (device === undefined) {
                    return { type: 'DeviceCancelled' as const };
                }

                const result = await deps.bitcoinSign(
                    { networkSymbol, accountType: account.accountType, device },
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
                isDeviceReady={device !== undefined}
                page="sign"
                isCompleted={form.isSubmitSuccessful}
                isSubmitting={form.isSubmitting}
                onSubmit={form.handleFormSubmit}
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
                            onBlur={field.onBlur}
                            onChange={path => {
                                // Before the first submit the form validates only on blur, so
                                // picking an address would otherwise keep the empty picker's error.
                                field.clearError();
                                field.onChange(path);
                            }}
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
                                field.onChange(message);
                                // A typed message is checked right away, so its length and hex
                                // validity show while typing.
                                if (message.text !== '') {
                                    field.validate();
                                } else if (!form.isSubmitted) {
                                    // Deleting the message drops its error; the empty field is
                                    // reported on blur or submit.
                                    field.clearError();
                                }
                            }}
                            error={field.renderError()}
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
