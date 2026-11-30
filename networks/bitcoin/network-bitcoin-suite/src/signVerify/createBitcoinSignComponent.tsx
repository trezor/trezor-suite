import { type FunctionComponent, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { zodResolver } from '@hookform/resolvers/zod';

import { Translation, type TranslationKey } from '@suite/intl';
import {
    SignVerifyAddressSelect,
    SignVerifyFormat,
    SignVerifyMessage,
    type SignVerifyMessageValue,
    type SignVerifyPage,
    SignVerifySignForm,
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
    address: BitcoinLikeAddress | '';
    message: SignVerifyMessageValue;
    signature: string;
    format: BitcoinSignatureFormat;
};

const DEFAULT_VALUES: BitcoinSignValues = {
    path: '',
    address: '',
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
    // Filled together with the path, there is nothing to check on its own.
    address: z.custom<BitcoinLikeAddress | ''>(value => typeof value === 'string'),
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

        return (
            <SignVerifySignForm
                form={form}
                onPageChange={onPageChange}
                sign={async ({ path, message: { text: message, hex }, format }, device) => {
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

                    if (result.success) {
                        form.setValue('signature', result.payload.signature);
                    }

                    return result;
                }}
            >
                {formats.length > 1 && (
                    <SignVerifyFormat
                        form={form}
                        name="format"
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
                    />
                )}
                <SignVerifyAddressSelect
                    form={form}
                    pathName="path"
                    addressName="address"
                    addressGroups={addressGroups}
                />
                <SignVerifyMessage form={form} name="message" />
                <SignVerifySignature form={form} name="signature" page="sign" />
            </SignVerifySignForm>
        );
    };
