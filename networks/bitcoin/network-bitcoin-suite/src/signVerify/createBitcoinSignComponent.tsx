import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';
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
    createPath,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import { createFormValidation, createOneOf } from '@trezor/form-validation';
import {
    BITCOIN_DEFAULT_SIGNATURE_FORMAT,
    BITCOIN_SIGNATURE_FORMATS,
    type BitcoinSignDep,
    getBitcoinSignatureFormats,
} from '@trezor/network-bitcoin-suite-common';
import {
    type BitcoinNetworkSymbol,
    isBitcoinLikeDerivationPath,
} from '@trezor/network-bitcoin-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

import { BitcoinSignVerifyFormat } from './BitcoinSignVerifyFormat';

type BitcoinSignValues = typeof bitcoinSignSchema.Input;

const DEFAULT_VALUES: BitcoinSignValues = {
    path: '',
    message: { text: '', hex: false },
    signature: '',
    format: BITCOIN_DEFAULT_SIGNATURE_FORMAT,
};

const bitcoinSignSchema = object({
    // Empty until an address is picked.
    path: createPath(isBitcoinLikeDerivationPath),
    message: Message,
    signature: String,
    format: createOneOf(BITCOIN_SIGNATURE_FORMATS),
});

type BitcoinSignOutput = typeof bitcoinSignSchema.Output;

const { resolver, renderError } = createFormValidation(bitcoinSignSchema, {
    path: defaultAddressSelectErrorRenderers,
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

        const form = useForm<BitcoinSignValues, unknown, BitcoinSignOutput>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver,
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting, isSubmitted } = form.formState;

        const sign = async (values: BitcoinSignOutput) => {
            if (device === undefined) {
                // A plain return would count as a successful submit and show the form as completed.
                form.setError('root', { type: 'DeviceCancelled' });

                return;
            }

            const result = await deps.bitcoinSign(
                { networkSymbol, accountType: account.accountType, device },
                {
                    path: values.path,
                    message: values.message.text,
                    hex: values.message.hex,
                    format: values.format,
                },
            );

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
                isDeviceReady={device !== undefined}
                page="sign"
                isCompleted={isSubmitSuccessful}
                isSubmitting={isSubmitting}
                onSubmit={form.handleSubmit(sign)}
                onClear={() => form.reset()}
            >
                {formats.length > 1 && (
                    <Controller
                        control={form.control}
                        name="format"
                        render={({ field }) => (
                            <BitcoinSignVerifyFormat
                                {...field}
                                formats={formats}
                                isCompleted={isSubmitSuccessful}
                            />
                        )}
                    />
                )}
                <Controller
                    control={form.control}
                    name="path"
                    render={({ field, fieldState }) => (
                        <SignVerifyAddressSelect
                            {...field}
                            onChange={path => {
                                // Before the first submit the form validates only on blur, so
                                // picking an address would otherwise keep the empty picker's error.
                                form.clearErrors('path');
                                field.onChange(path);
                            }}
                            error={renderError(field.name, fieldState.error)}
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
                            onChange={message => {
                                field.onChange(message);
                                checkTypedMessage(message.text);
                            }}
                            error={renderError(field.name, fieldState.error)}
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
