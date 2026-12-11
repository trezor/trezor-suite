import { type FunctionComponent, useState } from 'react';
import { useSelector } from 'react-redux';

import { String, object } from '@evolu/common';

import {
    SignVerifyAddressSelect,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifyPublicKey,
    SignVerifySignature,
    defaultAddressSelectErrorRenderers,
    defaultMessageErrorRenderers,
} from '@suite/sign-verify';
import {
    Message,
    type SignAddressGroup,
    type SignAddressesRootState,
    createPath,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import {
    clearFieldError,
    createOneOf,
    evoluFormOptions,
    renderFieldTypeError,
    useForm,
    useStore,
} from '@trezor/form-tanstack';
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

const DEFAULT_VALUES: CardanoSignInput = {
    path: '',
    message: { text: '', hex: false },
    signature: '',
    pubKey: '',
    format: CARDANO_DEFAULT_SIGNATURE_FORMAT,
};

export type CardanoSignComponentDeps = CardanoSignDep;

export type CardanoSignComponent = FunctionComponent<SignVerifyProps<CardanoNetworkSymbol>>;

export const createCardanoSignComponent =
    (deps: CardanoSignComponentDeps): CardanoSignComponent =>
    ({ networkSymbol, account, device }) => {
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

        const [isCompleted, setIsCompleted] = useState(false);

        const form = useForm({
            defaultValues: DEFAULT_VALUES,
            ...evoluFormOptions(cardanoSignSchema, { mode: 'blur' }),
            onSubmit: async ({ value, formApi }) => {
                if (device === undefined) return;

                const parsed = cardanoSignSchema.fromUnknown(value, { errors: 'all' });

                if (!parsed.ok) return;

                const result = await deps.cardanoSign(
                    {
                        networkSymbol,
                        accountIndex: account.index,
                        accountType: account.accountType,
                        device,
                    },
                    {
                        path: parsed.value.path,
                        message: parsed.value.message.text,
                        hex: parsed.value.message.hex,
                        format: parsed.value.format,
                    },
                );

                if (!result.success) return;

                formApi.setFieldValue('signature', result.payload.signature);
                formApi.setFieldValue('pubKey', result.payload.pubKey);
                setIsCompleted(true);
            },
        });

        const isSubmitting = useStore(form.store, state => state.isSubmitting);
        const isSubmitted = useStore(form.store, state => state.submissionAttempts > 0);

        return (
            <SignVerifyForm
                isDeviceReady={device !== undefined}
                page="sign"
                isCompleted={isCompleted}
                isSubmitting={isSubmitting}
                onSubmit={event => {
                    event.preventDefault();
                    void form.handleSubmit();
                }}
                onClear={() => {
                    form.reset();
                    setIsCompleted(false);
                }}
            >
                <form.Field name="format">
                    {field => (
                        <CardanoSignVerifyFormat
                            value={field.state.value}
                            onChange={field.handleChange}
                            isCompleted={isCompleted}
                        />
                    )}
                </form.Field>
                <form.Field name="path">
                    {field => (
                        <SignVerifyAddressSelect
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={path => {
                                // Before the first submit the form validates only on blur, so
                                // picking an address would otherwise keep the empty picker's error.
                                clearFieldError(field);
                                field.handleChange(path);
                            }}
                            error={renderFieldTypeError(
                                field.state.meta.errors[0],
                                defaultAddressSelectErrorRenderers,
                            )}
                            addressGroups={[stakeGroup, ...addressGroups]}
                            isCompleted={isCompleted}
                        />
                    )}
                </form.Field>
                <form.Field name="message">
                    {field => (
                        <SignVerifyMessage
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={message => {
                                field.handleChange(message);
                                // A typed message is checked right away, so its length and hex
                                // validity show while typing.
                                if (message.text !== '') {
                                    void field.validate('submit');
                                } else if (!isSubmitted) {
                                    // Deleting the message drops its error; the empty field is
                                    // reported on blur or submit.
                                    clearFieldError(field);
                                }
                            }}
                            error={renderFieldTypeError(
                                field.state.meta.errors[0],
                                defaultMessageErrorRenderers,
                            )}
                            isCompleted={isCompleted}
                        />
                    )}
                </form.Field>
                <form.Field name="signature">
                    {field => (
                        <SignVerifySignature
                            value={field.state.value}
                            onChange={field.handleChange}
                            onBlur={field.handleBlur}
                            page="sign"
                            isCompleted={isCompleted}
                        />
                    )}
                </form.Field>
                <form.Field name="pubKey">
                    {field => (
                        <SignVerifyPublicKey value={field.state.value} isCompleted={isCompleted} />
                    )}
                </form.Field>
            </SignVerifyForm>
        );
    };
