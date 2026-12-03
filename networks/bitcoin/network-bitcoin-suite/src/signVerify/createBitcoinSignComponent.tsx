import { type FunctionComponent } from 'react';
import { Controller, type FieldError, useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { zodResolver } from '@hookform/resolvers/zod';

import { Translation, type TranslationKey } from '@suite/intl';
import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
} from '@suite/sign-verify';
import {
    type SignAddressesRootState,
    type SignVerifyMessageValue,
    createPathSchema,
    flattenMessage,
    messageSchema,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import {
    BITCOIN_DEFAULT_SIGNATURE_FORMAT,
    BITCOIN_SIGNATURE_FORMATS,
    type BitcoinSignDep,
    type BitcoinSignatureFormat,
    getBitcoinSignatureFormats,
} from '@trezor/network-bitcoin-suite-common';
import {
    type BitcoinLikeDerivationPath,
    type BitcoinNetworkSymbol,
    isBitcoinLikeDerivationPath,
} from '@trezor/network-bitcoin-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { type InferShapeErrors, z } from '@trezor/zod';

import { BitcoinSignVerifyFormat } from './BitcoinSignVerifyFormat';

type BitcoinSignValues = {
    // Empty until an address is picked.
    path: BitcoinLikeDerivationPath | '';
    message: SignVerifyMessageValue;
    signature: string;
    format: BitcoinSignatureFormat;
};

const DEFAULT_VALUES: BitcoinSignValues = {
    path: '',
    message: { text: '', hex: false },
    signature: '',
    format: BITCOIN_DEFAULT_SIGNATURE_FORMAT,
};

const bitcoinSignFields = {
    // Empty until an address is picked.
    path: createPathSchema<BitcoinLikeDerivationPath | '', BitcoinLikeDerivationPath>(
        isBitcoinLikeDerivationPath,
    ),
    message: messageSchema,
    signature: z.string(),
    format: z.enum(BITCOIN_SIGNATURE_FORMATS),
};

const bitcoinSignSchema = z.object(bitcoinSignFields).transform(flattenMessage);

type BitcoinSignOutput = z.output<typeof bitcoinSignSchema>;

type BitcoinSignError = InferShapeErrors<typeof bitcoinSignFields>;

const getErrorKey = (error: BitcoinSignError): TranslationKey => {
    switch (error) {
        case 'required':
            return 'TR_REQUIRED_FIELD';
        case 'tooLong':
            return 'TR_TOO_LONG';
        case 'invalidHex':
            return 'DATA_NOT_VALID_HEX';
    }
};

// The form library hands back the code the schema reported as the field's message.
const renderError = (error?: FieldError) =>
    error && <Translation id={getErrorKey(error.message as BitcoinSignError)} />;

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
            resolver: zodResolver(bitcoinSignSchema),
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting, isSubmitted } = form.formState;

        const sign = async (values: BitcoinSignOutput) => {
            if (device === undefined) {
                return;
            }

            const result = await deps.bitcoinSign(
                { networkSymbol, accountType: account.accountType, device },
                values,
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
                            error={renderError(fieldState.error)}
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
                            error={renderError(fieldState.error)}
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
