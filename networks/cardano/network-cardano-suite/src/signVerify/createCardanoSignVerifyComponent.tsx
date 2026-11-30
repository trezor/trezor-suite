import { type FunctionComponent } from 'react';
import { useSelector } from 'react-redux';

import { Translation, type TranslationKey } from '@suite/intl';
import {
    type SignVerifyMessageValue,
    SignVerifySubmitError,
    messageSchema,
    requiredStringSchema,
    signVerifyFormOptions,
    useSignVerifyForm,
} from '@suite/sign-verify';
import {
    type SignAddressGroup,
    type SignAddressesRootState,
    type SignVerifyReporterDep,
    getReadyDevice,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import {
    CARDANO_DEFAULT_SIGNATURE_FORMAT,
    CARDANO_SIGNATURE_FORMATS,
    type CardanoSignatureFormat,
    type SignCardanoMessageDep,
    getStakingPath,
} from '@trezor/network-cardano-suite-common';
import { type CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { z } from '@trezor/zod';

const FORMAT_LABELS: Record<CardanoSignatureFormat, TranslationKey> = {
    raw: 'TR_PUBLIC_KEY_RAW',
    cose: 'TR_PUBLIC_KEY_COSE',
};

const FORMAT_OPTIONS = CARDANO_SIGNATURE_FORMATS.map(value => ({
    value,
    label: <Translation id={FORMAT_LABELS[value]} />,
}));

type CardanoSignValues = {
    path: string;
    message: SignVerifyMessageValue;
    signature: string;
    pubKey: string;
    format: CardanoSignatureFormat;
};

const DEFAULT_VALUES: CardanoSignValues = {
    path: '',
    message: { text: '', hex: false },
    signature: '',
    pubKey: '',
    format: CARDANO_DEFAULT_SIGNATURE_FORMAT,
};

const cardanoSignSchema = z.object({
    path: requiredStringSchema,
    message: messageSchema,
    signature: z.string(),
    pubKey: z.string(),
    format: z.enum(CARDANO_SIGNATURE_FORMATS),
});

export type CardanoSignVerifyComponentDeps = SignCardanoMessageDep & SignVerifyReporterDep;

export type CardanoSignVerifyComponent = FunctionComponent<SignVerifyProps<CardanoNetworkSymbol>>;

export const createCardanoSignVerifyComponent =
    (deps: CardanoSignVerifyComponentDeps): CardanoSignVerifyComponent =>
    ({ networkSymbol, account }) => {
        const addressGroups = useSelector((state: SignAddressesRootState) =>
            selectAccountSignAddresses(state, account),
        );
        const stakeGroup: SignAddressGroup = {
            category: 'stake',
            addresses: [
                {
                    path: getStakingPath(account),
                    address: account.networkType === 'cardano' ? account.misc.staking.address : '',
                },
            ],
        };

        const form = useSignVerifyForm({
            ...signVerifyFormOptions,
            defaultValues: DEFAULT_VALUES,
            validators: { onDynamic: cardanoSignSchema },
            onSubmit: async ({ value, formApi, meta: { device } }) => {
                const { path, message, format } = cardanoSignSchema.parse(value);
                const readyDevice = getReadyDevice(device, 'signMessage');
                const result = readyDevice.success
                    ? await deps.signCardanoMessage(networkSymbol, {
                          device: readyDevice.payload,
                          accountIndex: account.index,
                          accountType: account.accountType,
                          path,
                          message: message.text,
                          hex: message.hex,
                          format,
                      })
                    : readyDevice;
                deps.signVerifyReporter.reportSign(
                    { symbol: networkSymbol, hex: message.hex },
                    result,
                );

                if (!result.success) {
                    throw new SignVerifySubmitError(result.error.type);
                }
                formApi.setFieldValue('signature', result.payload.signature);
                formApi.setFieldValue('pubKey', result.payload.pubKey);
            },
        });

        return (
            <form.AppForm>
                <form.SignVerifyForm page="sign">
                    <form.AppField name="format">
                        {field => <field.SignVerifyFormat options={FORMAT_OPTIONS} />}
                    </form.AppField>
                    <form.AppField name="path">
                        {field => (
                            <field.SignVerifyAddressSelect
                                addressGroups={[stakeGroup, ...addressGroups]}
                            />
                        )}
                    </form.AppField>
                    <form.AppField name="message">
                        {field => <field.SignVerifyMessage />}
                    </form.AppField>
                    <form.AppField name="signature">
                        {field => <field.SignVerifySignature page="sign" />}
                    </form.AppField>
                    <form.AppField name="pubKey">
                        {field => <field.SignVerifyPublicKey />}
                    </form.AppField>
                </form.SignVerifyForm>
            </form.AppForm>
        );
    };
