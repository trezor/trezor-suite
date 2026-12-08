import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { String, object } from '@evolu/common';

import {
    Message,
    type SignAddressGroup,
    type SignAddressesRootState,
    createPath,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    type WaitForDevice,
    defaultAddressSelectErrorRenderers,
    defaultFormatErrorRenderers,
    defaultMessageErrorRenderers,
} from '@suite-native/sign-verify';
import { createOneOf } from '@trezor/form-validation';
import { createFormValidation } from '@trezor/form-validation-rhf';
import {
    CARDANO_DEFAULT_SIGNATURE_FORMAT,
    CARDANO_SIGNATURE_FORMATS,
    type CardanoSignDep,
    getStakingPath,
} from '@trezor/network-cardano-suite-common';
import { type CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import type { SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';

import { CardanoSignVerifyFormat } from './CardanoSignVerifyFormat';

const cardanoSignSchema = object({
    path: createPath((value): value is string => value !== ''),
    message: Message,
    signature: String,
    format: createOneOf(CARDANO_SIGNATURE_FORMATS),
});

type CardanoSignInput = typeof cardanoSignSchema.Input;
type CardanoSignOutput = typeof cardanoSignSchema.Output;

const DEFAULT_VALUES: CardanoSignInput = {
    path: '',
    message: { text: '', hex: false },
    signature: '',
    format: CARDANO_DEFAULT_SIGNATURE_FORMAT,
};

const { resolver, renderError } = createFormValidation(cardanoSignSchema, {
    path: defaultAddressSelectErrorRenderers,
    message: defaultMessageErrorRenderers,
    signature: {},
    format: defaultFormatErrorRenderers,
});

export type CardanoSignComponentDeps = CardanoSignDep & SignVerifyReporterDep;

export type CardanoSignComponent = FunctionComponent<SignVerifyProps<CardanoNetworkSymbol>>;

export const createCardanoSignComponent =
    (deps: CardanoSignComponentDeps): CardanoSignComponent =>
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

        const form = useForm<CardanoSignInput, unknown, CardanoSignOutput>({
            mode: 'onSubmit',
            reValidateMode: 'onChange',
            resolver,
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
                deps.signVerifyReporter.reportSign(
                    { networkSymbol, hex: values.message.hex },
                    readyDevice,
                );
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
                            error={renderError(field.name, fieldState.error)}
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
                            error={renderError(field.name, fieldState.error)}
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
