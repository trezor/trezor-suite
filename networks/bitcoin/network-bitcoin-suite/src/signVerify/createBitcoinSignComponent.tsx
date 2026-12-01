import { type FunctionComponent, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { zodResolver } from '@hookform/resolvers/zod';

import { Translation, type TranslationKey } from '@suite/intl';
import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyFormat,
    SignVerifyMessage,
    type SignVerifyMessageValue,
    type SignVerifyPage,
    SignVerifySignature,
    messageSchema,
} from '@suite/sign-verify';
import {
    type SignAddress,
    type SignAddressGroup,
    type SignAddressesRootState,
    type SignVerifyReporterDep,
    getReadyDevice,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    BITCOIN_DEFAULT_SIGNATURE_FORMAT,
    BITCOIN_SIGNATURE_FORMATS,
    type BitcoinSignatureFormat,
    type SignBitcoinMessageDep,
    bitcoinValidator,
    getBitcoinSignatureFormats,
} from '@trezor/network-bitcoin-suite-common';
import {
    type BitcoinLikeAddress,
    type BitcoinLikeDerivationPath,
    type BitcoinNetworkSymbol,
    isBitcoinLikeDerivationPath,
} from '@trezor/network-bitcoin-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { narrowString, z } from '@trezor/zod';

const FORMAT_LABELS: Record<BitcoinSignatureFormat, TranslationKey> = {
    trezor: 'TR_BIP_SIG_FORMAT',
    electrum: 'TR_COMPATIBILITY_SIG_FORMAT',
};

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

const bitcoinSignSchema = z.object({
    // Empty until an address is picked; the picker offers only checked paths.
    path: narrowString<BitcoinLikeDerivationPath | '', BitcoinLikeDerivationPath>(
        isBitcoinLikeDerivationPath,
        'TR_REQUIRED_FIELD' satisfies TranslationKey,
    ),
    message: messageSchema,
    signature: z.string(),
    format: z.enum(BITCOIN_SIGNATURE_FORMATS),
});

type BitcoinSignAddress = SignAddress<BitcoinLikeAddress, BitcoinLikeDerivationPath>;

// The account's addresses come as plain strings, so only the valid ones are offered for signing.
const toBitcoinAddressGroups = (
    networkSymbol: BitcoinNetworkSymbol,
    groups: SignAddressGroup[],
): SignAddressGroup<BitcoinLikeAddress, BitcoinLikeDerivationPath>[] =>
    groups.map(({ category, addresses }) => ({
        category,
        addresses: addresses.filter(
            (signAddress): signAddress is BitcoinSignAddress =>
                bitcoinValidator.isAddressValid(networkSymbol, signAddress.address) &&
                isBitcoinLikeDerivationPath(signAddress.path),
        ),
    }));

type BitcoinSignOutput = z.output<typeof bitcoinSignSchema>;

export type BitcoinSignComponentDeps = SignBitcoinMessageDep & SignVerifyReporterDep;

type BitcoinSignComponentProps = SignVerifyProps<BitcoinNetworkSymbol> & {
    onPageChange: (page: SignVerifyPage) => void;
};

export type BitcoinSignComponent = FunctionComponent<BitcoinSignComponentProps>;

export const createBitcoinSignComponent =
    (deps: BitcoinSignComponentDeps): BitcoinSignComponent =>
    ({ networkSymbol, account, onPageChange }) => {
        const signAddressGroups = useSelector((state: SignAddressesRootState) =>
            selectAccountSignAddresses(state, account),
        );
        const addressGroups = useMemo(
            () => toBitcoinAddressGroups(networkSymbol, signAddressGroups),
            [networkSymbol, signAddressGroups],
        );

        const formats = getBitcoinSignatureFormats(networkSymbol, account.accountType);

        const form = useForm<BitcoinSignValues, unknown, BitcoinSignOutput>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver: zodResolver(bitcoinSignSchema),
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting, isSubmitted } = form.formState;

        const sign = async (
            { path, message: { text: message, hex }, format }: BitcoinSignOutput,
            device: TrezorDevice | undefined,
        ) => {
            const readyDevice = getReadyDevice(device, 'signMessage');
            const result = readyDevice.success
                ? await deps.signBitcoinMessage(networkSymbol, {
                      device: readyDevice.payload,
                      path,
                      message,
                      hex,
                      format,
                  })
                : readyDevice;
            deps.signVerifyReporter.reportSign(
                {
                    symbol: networkSymbol,
                    hex,
                    // Only an account offering the choice reports the picked format.
                    signatureFormat: formats.length > 1 ? format : undefined,
                },
                result,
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
                page="sign"
                onPageChange={onPageChange}
                isCompleted={isSubmitSuccessful}
                isSubmitting={isSubmitting}
                getSubmitHandler={device => form.handleSubmit(values => sign(values, device))}
                onClear={() => form.reset()}
            >
                {formats.length > 1 && (
                    <Controller
                        control={form.control}
                        name="format"
                        render={({ field }) => (
                            <SignVerifyFormat
                                value={field.value}
                                onChange={field.onChange}
                                options={formats.map(value => ({
                                    value,
                                    label: <Translation id={FORMAT_LABELS[value]} />,
                                }))}
                                tooltip={
                                    <Translation
                                        id="TR_FORMAT_TOOLTIP"
                                        values={{
                                            FormatDescription: chunks => <p>{chunks}</p>,
                                            span: chunks => <strong>{chunks}</strong>,
                                        }}
                                    />
                                }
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
