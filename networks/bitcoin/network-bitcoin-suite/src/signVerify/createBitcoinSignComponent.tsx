import { type FunctionComponent, useMemo } from 'react';
import { useSelector } from 'react-redux';

import { Translation, type TranslationKey } from '@suite/intl';
import {
    type SignVerifyMessageValue,
    type SignVerifyPage,
    SignVerifySubmitError,
    messageSchema,
    signVerifyFormOptions,
    useSignVerifyForm,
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

        const form = useSignVerifyForm({
            ...signVerifyFormOptions,
            defaultValues: DEFAULT_VALUES,
            validators: { onDynamic: bitcoinSignSchema },
            onSubmit: async ({ value, formApi, meta: { device } }) => {
                const { path, message, format } = bitcoinSignSchema.parse(value);
                const readyDevice = getReadyDevice(device, 'signMessage');
                const result = readyDevice.success
                    ? await deps.signBitcoinMessage(networkSymbol, {
                          device: readyDevice.payload,
                          path,
                          message: message.text,
                          hex: message.hex,
                          format,
                      })
                    : readyDevice;
                deps.signVerifyReporter.reportSign(
                    {
                        symbol: networkSymbol,
                        hex: message.hex,
                        // Only an account offering the choice reports the picked format.
                        signatureFormat: formats.length > 1 ? format : undefined,
                    },
                    result,
                );

                if (!result.success) {
                    throw new SignVerifySubmitError(result.error.type);
                }
                formApi.setFieldValue('signature', result.payload.signature);
            },
        });

        return (
            <form.AppForm>
                <form.SignVerifyForm page="sign" onPageChange={onPageChange}>
                    {formats.length > 1 && (
                        <form.AppField name="format">
                            {field => (
                                <field.SignVerifyFormat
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
                        </form.AppField>
                    )}
                    <form.AppField name="path">
                        {field => <field.SignVerifyAddressSelect addressGroups={addressGroups} />}
                    </form.AppField>
                    <form.AppField name="message">
                        {field => <field.SignVerifyMessage />}
                    </form.AppField>
                    <form.AppField name="signature">
                        {field => <field.SignVerifySignature page="sign" />}
                    </form.AppField>
                </form.SignVerifyForm>
            </form.AppForm>
        );
    };
