import { type FunctionComponent } from 'react';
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
    SignVerifyPublicKey,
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
import { type TrezorDevice } from '@suite-common/suite-types';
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

        const { isSubmitSuccessful, isSubmitting, isSubmitted } = form.formState;

        const sign = async (
            { path, message: { text: message, hex }, format }: CardanoSignValues,
            device: TrezorDevice | undefined,
        ) => {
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

            if (!result.success) {
                // The root error keeps the cancelled or failed signing from counting as a
                // successful submit.
                form.setError('root', { type: result.error.type });

                return;
            }
            form.setValue('signature', result.payload.signature);
            form.setValue('pubKey', result.payload.pubKey);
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
                isCompleted={isSubmitSuccessful}
                isSubmitting={isSubmitting}
                getSubmitHandler={device => form.handleSubmit(values => sign(values, device))}
                onClear={() => form.reset()}
            >
                <Controller
                    control={form.control}
                    name="format"
                    render={({ field }) => (
                        <SignVerifyFormat
                            value={field.value}
                            onChange={field.onChange}
                            options={FORMAT_OPTIONS}
                            isCompleted={isSubmitSuccessful}
                        />
                    )}
                />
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
                            addressGroups={[stakeGroup, ...addressGroups]}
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
                <Controller
                    control={form.control}
                    name="pubKey"
                    render={({ field }) => (
                        <SignVerifyPublicKey value={field.value} isCompleted={isSubmitSuccessful} />
                    )}
                />
            </SignVerifyForm>
        );
    };
