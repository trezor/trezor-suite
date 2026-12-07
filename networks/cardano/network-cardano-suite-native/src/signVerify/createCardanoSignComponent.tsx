import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { zodResolver } from '@hookform/resolvers/zod';

import { type ReceiveRootState, selectTouchedAddresses } from '@suite-common/receive';
import {
    type SignAddressGroup,
    type SignVerifyMessageValue,
    flattenMessage,
    getAccountSignAddresses,
    messageSchema,
    requiredStringSchema,
} from '@suite-common/sign-verify';
import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    type WaitForDevice,
    getSignVerifyErrorKey,
} from '@suite-native/sign-verify';
import {
    CARDANO_DEFAULT_SIGNATURE_FORMAT,
    CARDANO_SIGNATURE_FORMATS,
    type CardanoSignDep,
    type CardanoSignatureFormat,
    getStakingPath,
} from '@trezor/network-cardano-suite-common';
import { type CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import type { SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';
import { z } from '@trezor/zod';

import { CardanoSignVerifyFormat } from './CardanoSignVerifyFormat';

type CardanoSignValues = {
    path: string;
    message: SignVerifyMessageValue;
    signature: string;
    format: CardanoSignatureFormat;
};

const DEFAULT_VALUES: CardanoSignValues = {
    path: '',
    message: { text: '', hex: false },
    signature: '',
    format: CARDANO_DEFAULT_SIGNATURE_FORMAT,
};

const cardanoSignSchema = z
    .object({
        path: requiredStringSchema,
        message: messageSchema,
        signature: z.string(),
        format: z.enum(CARDANO_SIGNATURE_FORMATS),
    })
    .transform(flattenMessage);

type CardanoSignOutput = z.output<typeof cardanoSignSchema>;

export type CardanoSignComponentDeps = CardanoSignDep & SignVerifyReporterDep;

export type CardanoSignComponent = FunctionComponent<SignVerifyProps<CardanoNetworkSymbol>>;

export const createCardanoSignComponent =
    (deps: CardanoSignComponentDeps): CardanoSignComponent =>
    ({ networkSymbol, account }) => {
        const touchedAddresses = useSelector((state: ReceiveRootState) =>
            selectTouchedAddresses(state, account.key),
        );
        const addressGroups = getAccountSignAddresses(account.addresses, touchedAddresses);
        const stakeGroup: SignAddressGroup = {
            category: 'stake',
            addresses: [
                {
                    path: getStakingPath(account),
                    address: account.networkType === 'cardano' ? account.misc.staking.address : '',
                },
            ],
        };

        const form = useForm<CardanoSignValues, unknown, CardanoSignOutput>({
            mode: 'onSubmit',
            reValidateMode: 'onChange',
            resolver: zodResolver(cardanoSignSchema),
            defaultValues: DEFAULT_VALUES,
        });

        const { isSubmitSuccessful, isSubmitting } = form.formState;

        const sign = async (values: CardanoSignOutput, waitForDevice: WaitForDevice) => {
            const readyDevice = await waitForDevice();

            if (readyDevice === null) {
                // Backing out of the device prompt leaves the form as it was.
                form.setError('root', { type: 'DeviceCancelled' });

                return;
            }

            if (!readyDevice.success) {
                deps.signVerifyReporter.reportSign({ networkSymbol, hex: values.hex }, readyDevice);
                form.setError('root', { type: readyDevice.error.type });

                return;
            }

            const result = await deps.cardanoSign(
                {
                    networkSymbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                    device: readyDevice.payload,
                },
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
                <Controller
                    control={form.control}
                    name="format"
                    render={({ field }) => (
                        <CardanoSignVerifyFormat {...field} isCompleted={isSubmitSuccessful} />
                    )}
                />
                <Controller
                    control={form.control}
                    name="path"
                    render={({ field, fieldState }) => (
                        <SignVerifyAddressSelect
                            {...field}
                            error={getSignVerifyErrorKey(fieldState.error)}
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
                            {...field}
                            onChange={message => {
                                field.onChange(message);
                                // Switching Hex rechecks a typed message at once.
                                if (message.hex !== field.value.hex && message.text !== '') {
                                    form.trigger('message');
                                }
                            }}
                            error={getSignVerifyErrorKey(fieldState.error)}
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
