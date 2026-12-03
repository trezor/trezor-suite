import { type FunctionComponent } from 'react';
import { Controller, type FieldError, useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { zodResolver } from '@hookform/resolvers/zod';

import { Translation, type TranslationKey } from '@suite/intl';
import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifyPublicKey,
    SignVerifySignature,
} from '@suite/sign-verify';
import {
    type SignAddressGroup,
    type SignAddressesRootState,
    type SignVerifyMessageValue,
    flattenMessage,
    messageSchema,
    requiredStringSchema,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import {
    CARDANO_DEFAULT_SIGNATURE_FORMAT,
    CARDANO_SIGNATURE_FORMATS,
    type CardanoSignDep,
    type CardanoSignatureFormat,
    getStakingPath,
} from '@trezor/network-cardano-suite-common';
import { type CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { type InferShapeErrors, z } from '@trezor/zod';

import { CardanoSignVerifyFormat } from './CardanoSignVerifyFormat';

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

const cardanoSignFields = {
    path: requiredStringSchema,
    message: messageSchema,
    signature: z.string(),
    pubKey: z.string(),
    format: z.enum(CARDANO_SIGNATURE_FORMATS),
};

const cardanoSignSchema = z.object(cardanoSignFields).transform(flattenMessage);

type CardanoSignOutput = z.output<typeof cardanoSignSchema>;

type CardanoSignError = InferShapeErrors<typeof cardanoSignFields>;

const getErrorKey = (error: CardanoSignError): TranslationKey => {
    switch (error) {
        case 'required':
            return 'TR_REQUIRED_FIELD';
        case 'tooLong':
            return 'TR_TOO_LONG';
        case 'invalidHex':
            return 'DATA_NOT_VALID_HEX';
    }
};

// The form library hands back the code the schema reported as the field's message.
const renderError = (error?: FieldError) =>
    error && <Translation id={getErrorKey(error.message as CardanoSignError)} />;

export type CardanoSignComponentDeps = CardanoSignDep;

export type CardanoSignComponent = FunctionComponent<SignVerifyProps<CardanoNetworkSymbol>>;

export const createCardanoSignComponent =
    (deps: CardanoSignComponentDeps): CardanoSignComponent =>
    ({ networkSymbol, account, device }) => {
        const addressGroups = useSelector((state: SignAddressesRootState) =>
            selectAccountSignAddresses(state, account),
        );
        const form = useForm<CardanoSignValues, unknown, CardanoSignOutput>({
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

        const sign = async (values: CardanoSignOutput) => {
            if (device === undefined) {
                return;
            }

            const result = await deps.cardanoSign(
                {
                    networkSymbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                    device,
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
                            error={renderError(fieldState.error)}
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
                            error={renderError(fieldState.error)}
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
