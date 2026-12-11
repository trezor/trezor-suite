import { type FunctionComponent, useState } from 'react';

import { object } from '@evolu/common';

import {
    SignVerifyAddressInput,
    SignVerifyForm,
    SignVerifyMessage,
    SignVerifySignature,
    defaultAddressErrorRenderers,
    defaultMessageErrorRenderers,
    defaultNetworkSignatureErrorRenderers,
} from '@suite/sign-verify';
import { Message, createAddress, createSignature } from '@suite-common/sign-verify';
import {
    clearFieldError,
    evoluFormOptions,
    renderFieldTypeError,
    useForm,
    useStore,
} from '@trezor/form-tanstack';
import {
    type BitcoinVerifyDep,
    bitcoinValidator,
    isBitcoinLikeSignature,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinLikeAddress, type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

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

export type BitcoinVerifyComponentDeps = BitcoinVerifyDep;

export type BitcoinVerifyComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinVerifyComponent =
    (deps: BitcoinVerifyComponentDeps): BitcoinVerifyComponent =>
    ({ networkSymbol, device }) => {
        const schema = createBitcoinVerifySchema(networkSymbol);
        const [outcome, setOutcome] = useState<'idle' | 'verified' | 'failed'>('idle');

        const form = useForm({
            defaultValues: DEFAULT_VALUES,
            ...evoluFormOptions(schema, { mode: 'blur' }),
            listeners: {
                onChange: () => {
                    if (outcome === 'failed') {
                        setOutcome('idle');
                    }
                },
            },
            onSubmit: async ({ value }) => {
                if (device === undefined) return;

                const parsed = schema.fromUnknown(value, { errors: 'all' });

                if (!parsed.ok) return;

                const result = await deps.bitcoinVerify(
                    { networkSymbol, device },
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
        const isSubmitted = useStore(form.store, state => state.submissionAttempts > 0);
        const isCompleted = outcome === 'verified';
        const hasFailedVerification = outcome === 'failed';

        return (
            <SignVerifyForm
                isDeviceReady={device !== undefined}
                page="verify"
                isCompleted={isCompleted}
                hasFailedVerification={hasFailedVerification}
                isSubmitting={isSubmitting}
                onSubmit={event => {
                    event.preventDefault();
                    void form.handleSubmit();
                }}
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
