import { type FunctionComponent, useState } from 'react';

import { object } from '@evolu/common';

import { Message, createAddress, createSignature } from '@suite-common/sign-verify';
import {
    SignVerifyAddressInput,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    type WaitForDevice,
    defaultAddressErrorRenderers,
    defaultMessageErrorRenderers,
    defaultNetworkSignatureErrorRenderers,
} from '@suite-native/sign-verify';
import {
    evoluFormOptions,
    renderFieldTypeError,
    submitMeta,
    useForm,
    useStore,
} from '@trezor/form-tanstack';
import {
    type BitcoinVerifyDep,
    bitcoinValidator,
    isBitcoinLikeSignature,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinLikeAddress, type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';

const createBitcoinVerifySchema = (networkSymbol: BitcoinNetworkSymbol) =>
    object({
        address: createAddress((value): value is BitcoinLikeAddress =>
            bitcoinValidator.isAddressValid(networkSymbol, value),
        ),
        message: Message,
        signature: createSignature(isBitcoinLikeSignature),
    });

type BitcoinVerifyInput = ReturnType<typeof createBitcoinVerifySchema>['Input'];

const DEFAULT_VALUES: BitcoinVerifyInput = {
    address: '',
    message: { text: '', hex: false },
    signature: '',
};

export type BitcoinVerifyComponentDeps = BitcoinVerifyDep & SignVerifyReporterDep;

export type BitcoinVerifyComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinVerifyComponent =
    (deps: BitcoinVerifyComponentDeps): BitcoinVerifyComponent =>
    ({ networkSymbol }) => {
        const schema = createBitcoinVerifySchema(networkSymbol);
        const [outcome, setOutcome] = useState<'idle' | 'verified' | 'failed'>('idle');

        const form = useForm({
            defaultValues: DEFAULT_VALUES,
            ...evoluFormOptions(schema, { mode: 'submit' }),
            onSubmitMeta: submitMeta<WaitForDevice>(),
            listeners: {
                onChange: () => {
                    if (outcome === 'failed') {
                        setOutcome('idle');
                    }
                },
            },
            onSubmit: async ({ value, meta: waitForDevice }) => {
                if (waitForDevice === undefined) return;

                const parsed = schema.fromUnknown(value, { errors: 'all' });

                if (!parsed.ok) return;

                const readyDevice = await waitForDevice();

                // Backing out of the device prompt leaves the form as it was.
                if (readyDevice === null) return;

                if (!readyDevice.success) {
                    deps.signVerifyReporter.reportVerify(
                        { networkSymbol, hex: parsed.value.message.hex },
                        readyDevice,
                    );
                    setOutcome('failed');

                    return;
                }

                const result = await deps.bitcoinVerify(
                    { networkSymbol, device: readyDevice.payload },
                    {
                        address: parsed.value.address,
                        signature: parsed.value.signature,
                        message: parsed.value.message.text,
                        hex: parsed.value.message.hex,
                    },
                );

                if (!result.success) {
                    // Cancelling on the device leaves the form as it was: nothing failed to verify.
                    if (result.error.type !== 'DeviceCancelled') {
                        setOutcome('failed');
                    }

                    return;
                }

                setOutcome('verified');
            },
        });

        const isSubmitting = useStore(form.store, state => state.isSubmitting);
        const isCompleted = outcome === 'verified';
        const hasFailedVerification = outcome === 'failed';

        return (
            <SignVerifyForm
                page="verify"
                isCompleted={isCompleted}
                hasFailedVerification={hasFailedVerification}
                isSubmitting={isSubmitting}
                getSubmitHandler={waitForDevice => () => form.handleSubmit(waitForDevice)}
                onClear={() => {
                    form.reset();
                    setOutcome('idle');
                }}
            >
                <form.Field name="address">
                    {field => (
                        <SignVerifyAddressInput
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={field.handleChange}
                            error={renderFieldTypeError(
                                field.state.meta.errors[0],
                                defaultAddressErrorRenderers,
                            )}
                            isCompleted={isCompleted}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                </form.Field>
                <form.Field name="message">
                    {field => (
                        <SignVerifyMessage
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={field.handleChange}
                            error={renderFieldTypeError(
                                field.state.meta.errors[0],
                                defaultMessageErrorRenderers,
                            )}
                            page="verify"
                            isCompleted={isCompleted}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                </form.Field>
                <form.Field name="signature">
                    {field => (
                        <SignVerifySignature
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={field.handleChange}
                            error={renderFieldTypeError(
                                field.state.meta.errors[0],
                                defaultNetworkSignatureErrorRenderers,
                            )}
                            page="verify"
                            isCompleted={isCompleted}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                </form.Field>
            </SignVerifyForm>
        );
    };
