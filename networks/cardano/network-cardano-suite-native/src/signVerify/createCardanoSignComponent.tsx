import { type FunctionComponent, useState } from 'react';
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
    defaultMessageErrorRenderers,
} from '@suite-native/sign-verify';
import {
    createOneOf,
    evoluFormOptions,
    renderFieldTypeError,
    submitMeta,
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

const DEFAULT_VALUES: CardanoSignInput = {
    path: '',
    message: { text: '', hex: false },
    signature: '',
    format: CARDANO_DEFAULT_SIGNATURE_FORMAT,
};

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

        const [isCompleted, setIsCompleted] = useState(false);

        const form = useForm({
            defaultValues: DEFAULT_VALUES,
            ...evoluFormOptions(cardanoSignSchema, { mode: 'submit' }),
            onSubmitMeta: submitMeta<WaitForDevice>(),
            onSubmit: async ({ value, meta: waitForDevice, formApi }) => {
                if (waitForDevice === undefined) return;

                const parsed = cardanoSignSchema.fromUnknown(value, { errors: 'all' });

                if (!parsed.ok) return;

                const readyDevice = await waitForDevice();

                // Backing out of the device prompt leaves the form as it was.
                if (readyDevice === null) return;

                if (!readyDevice.success) {
                    deps.signVerifyReporter.reportSign(
                        { networkSymbol, hex: parsed.value.message.hex },
                        readyDevice,
                    );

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
                        path: parsed.value.path,
                        message: parsed.value.message.text,
                        hex: parsed.value.message.hex,
                        format: parsed.value.format,
                    },
                );

                if (!result.success) return;

                formApi.setFieldValue('signature', result.payload.signature);
                setIsCompleted(true);
            },
        });

        const isSubmitting = useStore(form.store, state => state.isSubmitting);

        return (
            <SignVerifyForm
                page="sign"
                isCompleted={isCompleted}
                isSubmitting={isSubmitting}
                getSubmitHandler={waitForDevice => () => form.handleSubmit(waitForDevice)}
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
                            onChange={field.handleChange}
                            onBlur={field.handleBlur}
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
                                const didToggleHex = message.hex !== field.state.value.hex;
                                field.handleChange(message);
                                // Switching Hex rechecks a typed message at once.
                                if (didToggleHex && message.text !== '') {
                                    void field.validate('submit');
                                }
                            }}
                            error={renderFieldTypeError(
                                field.state.meta.errors[0],
                                defaultMessageErrorRenderers,
                            )}
                            page="sign"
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
            </SignVerifyForm>
        );
    };
