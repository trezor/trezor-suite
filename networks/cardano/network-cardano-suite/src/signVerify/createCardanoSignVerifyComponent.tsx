import { type FunctionComponent } from 'react';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { zodResolver } from '@hookform/resolvers/zod';

import { Translation, type TranslationKey } from '@suite/intl';
import {
    SignVerifyAddressSelect,
    SignVerifyFormat,
    SignVerifyMessage,
    type SignVerifyMessageValue,
    SignVerifyPublicKey,
    SignVerifySignForm,
    SignVerifySignature,
    messageSchema,
    requiredStringSchema,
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
    address: string;
    message: SignVerifyMessageValue;
    signature: string;
    pubKey: string;
    format: CardanoSignatureFormat;
};

const DEFAULT_VALUES: CardanoSignValues = {
    path: '',
    address: '',
    message: { text: '', hex: false },
    signature: '',
    pubKey: '',
    format: CARDANO_DEFAULT_SIGNATURE_FORMAT,
};

const cardanoSignSchema = z.object({
    path: requiredStringSchema,
    address: z.string(),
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
        const form = useForm<CardanoSignValues>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver: zodResolver(cardanoSignSchema),
            defaultValues: DEFAULT_VALUES,
        });
        const stakeGroup: SignAddressGroup = {
            category: 'stake',
            addresses: [
                {
                    path: getStakingPath(account),
                    address: account.networkType === 'cardano' ? account.misc.staking.address : '',
                },
            ],
        };

        return (
            <SignVerifySignForm
                form={form}
                sign={async ({ path, message: { text: message, hex }, format }, device) => {
                    const readyDevice = getReadyDevice(device, 'signMessage');
                    const result = readyDevice.success
                        ? await deps.signCardanoMessage(networkSymbol, {
                              device: readyDevice.payload,
                              accountIndex: account.index,
                              accountType: account.accountType,
                              path,
                              message,
                              hex,
                              format,
                          })
                        : readyDevice;
                    deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex }, result);

                    if (result.success) {
                        form.setValue('signature', result.payload.signature);
                        form.setValue('pubKey', result.payload.pubKey);
                    }

                    return result;
                }}
            >
                <SignVerifyFormat form={form} name="format" options={FORMAT_OPTIONS} />
                <SignVerifyAddressSelect
                    form={form}
                    pathName="path"
                    addressName="address"
                    addressGroups={[stakeGroup, ...addressGroups]}
                />
                <SignVerifyMessage form={form} name="message" />
                <SignVerifySignature form={form} name="signature" page="sign" />
                <SignVerifyPublicKey form={form} name="pubKey" />
            </SignVerifySignForm>
        );
    };
