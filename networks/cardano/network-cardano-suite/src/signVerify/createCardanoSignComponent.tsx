import { type FunctionComponent } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { String, object } from '@evolu/common';

import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifyPublicKey,
    SignVerifySignature,
    defaultAddressSelectErrorRenderers,
    defaultFormatErrorRenderers,
    defaultMessageErrorRenderers,
} from '@suite/sign-verify';
import {
    Message,
    type SignAddressGroup,
    type SignAddressesRootState,
    createPath,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import { createOneOf } from '@trezor/form-validation';
import { createFormValidation } from '@trezor/form-validation-rhf';
import {
    CARDANO_DEFAULT_SIGNATURE_FORMAT,
    CARDANO_SIGNATURE_FORMATS,
    type CardanoSignDep,
    getStakingPath,
} from '@trezor/network-cardano-suite-common';
import { type CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

import { CardanoSignVerifyFormat } from './CardanoSignVerifyFormat';

const cardanoSignSchema = object({
    path: createPath((value): value is string => value !== ''),
    message: Message,
    signature: String,
    pubKey: String,
    format: createOneOf(CARDANO_SIGNATURE_FORMATS),
});

type CardanoSignInput = typeof cardanoSignSchema.Input;
type CardanoSignOutput = typeof cardanoSignSchema.Output;

const DEFAULT_VALUES: CardanoSignInput = {
    path: '',
    message: { text: '', hex: false },
    signature: '',
    pubKey: '',
    format: CARDANO_DEFAULT_SIGNATURE_FORMAT,
};

const { resolver, renderError } = createFormValidation(cardanoSignSchema, {
    path: defaultAddressSelectErrorRenderers,
    message: defaultMessageErrorRenderers,
    signature: {},
    pubKey: {},
    format: defaultFormatErrorRenderers,
});

export type CardanoSignComponentDeps = CardanoSignDep;

export type CardanoSignComponent = FunctionComponent<SignVerifyProps<CardanoNetworkSymbol>>;

export const createCardanoSignComponent =
    (deps: CardanoSignComponentDeps): CardanoSignComponent =>
    ({ networkSymbol, account, device }) => {
        const addressGroups = useSelector((state: SignAddressesRootState) =>
            selectAccountSignAddresses(state, account),
        );

        const form = useForm<CardanoSignInput, unknown, CardanoSignOutput>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver,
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

        const sign = async (values: CardanoSignOutput) => {
            if (device === undefined) {
                // A plain return would count as a successful submit and show the form as completed.
                form.setError('root', { type: 'DeviceCancelled' });

                return;
            }

            const result = await deps.cardanoSign(
                {
                    networkSymbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                    device,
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
                isDeviceReady={device !== undefined}
                page="sign"
                isCompleted={isSubmitSuccessful}
                isSubmitting={isSubmitting}
                onSubmit={form.handleSubmit(sign)}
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
                            onChange={path => {
                                // Before the first submit the form validates only on blur, so
                                // picking an address would otherwise keep the empty picker's error.
                                form.clearErrors('path');
                                field.onChange(path);
                            }}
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
                                checkTypedMessage(message.text);
                            }}
                            error={renderError(field.name, fieldState.error)}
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
