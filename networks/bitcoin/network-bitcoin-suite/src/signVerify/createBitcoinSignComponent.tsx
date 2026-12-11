import { type FunctionComponent, useState } from 'react';
import { useSelector } from 'react-redux';

import { String, object } from '@evolu/common';

import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    defaultAddressSelectErrorRenderers,
    defaultMessageErrorRenderers,
} from '@suite/sign-verify';
import {
    Message,
    type SignAddressesRootState,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import {
    clearFieldError,
    createOneOf,
    evoluFormOptions,
    renderFieldTypeError,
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
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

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

export type BitcoinSignComponentDeps = BitcoinSignDep;

export type BitcoinSignComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinSignComponent =
    (deps: BitcoinSignComponentDeps): BitcoinSignComponent =>
    ({ networkSymbol, account, device }) => {
        const addressGroups = useSelector((state: SignAddressesRootState) =>
            selectAccountSignAddresses(state, account),
        );

        const formats = getBitcoinSignatureFormats(networkSymbol, account.accountType);

        const [isCompleted, setIsCompleted] = useState(false);

        const form = useForm({
            defaultValues: DEFAULT_VALUES,
            ...evoluFormOptions(bitcoinSignSchema, { mode: 'blur' }),
            onSubmit: async ({ value, formApi }) => {
                if (device === undefined) return;

                const parsed = bitcoinSignSchema.fromUnknown(value, { errors: 'all' });

                if (!parsed.ok) return;

                const result = await deps.bitcoinSign(
                    { networkSymbol, accountType: account.accountType, device },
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
                            onBlur={field.handleBlur}
                            onChange={path => {
                                // Before the first submit the form validates only on blur, so
                                // picking an address would otherwise keep the empty picker's error.
                                clearFieldError(field);
                                field.handleChange(path);
                            }}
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
