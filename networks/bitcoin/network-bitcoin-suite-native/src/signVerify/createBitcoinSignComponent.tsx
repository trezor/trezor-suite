import { type FunctionComponent } from 'react';
import { Controller, type FieldError, useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { zodResolver } from '@hookform/resolvers/zod';

import {
    type SignAddressesRootState,
    type SignVerifyMessageValue,
    type SignVerifyValidationError,
    createPathSchema,
    flattenMessage,
    messageSchema,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import { type TxKeyPath } from '@suite-native/intl';
import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    type WaitForDevice,
} from '@suite-native/sign-verify';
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
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';
import { z } from '@trezor/zod';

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

const bitcoinSignSchema = z
    .object({
        // Empty until an address is picked.
        path: createPathSchema<BitcoinLikeDerivationPath | '', BitcoinLikeDerivationPath>(
            isBitcoinLikeDerivationPath,
        ),
        message: messageSchema,
        signature: z.string(),
        format: z.enum(BITCOIN_SIGNATURE_FORMATS),
    })
    .transform(flattenMessage);

type BitcoinSignOutput = z.output<typeof bitcoinSignSchema>;

const getErrorKey = (error: SignVerifyValidationError): TxKeyPath => {
    switch (error) {
        case 'required':
            return 'forms.errors.mixed.required';
        case 'tooLong':
            return 'forms.errors.string.max';
        case 'invalidHex':
            return 'signAndVerify.hex.invalid';
        case 'invalidAddress':
            return 'signAndVerify.address.invalid';
        case 'invalidSignature':
            return 'signAndVerify.signature.invalid';
    }
};

// The form library hands back the code the schema reported as the field's message.
const toErrorKey = (error?: FieldError) =>
    error && getErrorKey(error.message as SignVerifyValidationError);

export type BitcoinSignComponentDeps = BitcoinSignDep;

export type BitcoinSignComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinSignComponent =
    (deps: BitcoinSignComponentDeps): BitcoinSignComponent =>
    ({ networkSymbol, account }) => {
        const addressGroups = useSelector((state: SignAddressesRootState) =>
            selectAccountSignAddresses(state, account),
        );

        const formats = getBitcoinSignatureFormats(networkSymbol, account.accountType);

        const form = useForm<BitcoinSignValues, unknown, BitcoinSignOutput>({
            mode: 'onSubmit',
            reValidateMode: 'onChange',
            resolver: zodResolver(bitcoinSignSchema),
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting } = form.formState;

        const sign = async (values: BitcoinSignOutput, waitForDevice: WaitForDevice) => {
            const device = await waitForDevice();

            if (device === null) {
                // Without a ready device nothing is called and the form stays as it was.
                form.setError('root', { type: 'DeviceCancelled' });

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

        return (
            <SignVerifyForm
                page="sign"
                isCompleted={isSubmitSuccessful}
                isSubmitting={isSubmitting}
                getSubmitHandler={waitForDevice =>
                    form.handleSubmit(values => sign(values, waitForDevice))
                }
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
                            error={toErrorKey(fieldState.error)}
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
                            error={toErrorKey(fieldState.error)}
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
