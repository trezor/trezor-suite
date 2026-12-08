import { type FunctionComponent } from 'react';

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
    type BitcoinVerifyDep,
    bitcoinValidator,
    isBitcoinLikeSignature,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinLikeAddress, type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { EvoluField, createEvoluForm } from '@trezor/tanstack-form';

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

const createBitcoinVerifyForm = (networkSymbol: BitcoinNetworkSymbol) =>
    createEvoluForm(createBitcoinVerifySchema(networkSymbol), {
        address: defaultAddressErrorRenderers,
        message: defaultMessageErrorRenderers,
        signature: defaultNetworkSignatureErrorRenderers,
    });

export type BitcoinVerifyComponentDeps = BitcoinVerifyDep;

export type BitcoinVerifyComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinVerifyComponent =
    (deps: BitcoinVerifyComponentDeps): BitcoinVerifyComponent =>
    ({ networkSymbol, device }) => {
        const bitcoinVerifyForm = createBitcoinVerifyForm(networkSymbol);

        const form = bitcoinVerifyForm.useForm({
            defaultValues: DEFAULT_VALUES,
            mode: 'blur',
            reValidateMode: 'change',
            onSubmit: async ({ value }) => {
                if (device === undefined) {
                    return { type: 'DeviceCancelled' as const };
                }

                const result = await deps.bitcoinVerify(
                    { networkSymbol, device },
                    {
                        address: value.address,
                        signature: value.signature,
                        message: value.message.text,
                        hex: value.message.hex,
                    },
                );

                if (!result.success) {
                    return result.error;
                }
            },
        });

        // Cancelling on the device leaves the form as it was: nothing failed to verify.
        const hasFailedVerification =
            form.submitError !== undefined && form.submitError.type !== 'DeviceCancelled';

        return (
            <SignVerifyForm
                isDeviceReady={device !== undefined}
                page="verify"
                isCompleted={form.isSubmitSuccessful}
                hasFailedVerification={hasFailedVerification}
                isSubmitting={form.isSubmitting}
                onSubmit={form.handleFormSubmit}
                onClear={form.reset}
            >
                <EvoluField form={form} name="address">
                    {field => (
                        <SignVerifyAddressInput
                            value={field.value}
                            onBlur={field.onBlur}
                            onChange={field.onChange}
                            error={field.renderError()}
                            isCompleted={form.isSubmitSuccessful}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                </EvoluField>
                <EvoluField form={form} name="message">
                    {field => (
                        <SignVerifyMessage
                            value={field.value}
                            onBlur={field.onBlur}
                            onChange={message => {
                                field.onChange(message);
                                // A typed message is checked right away, so its length and hex
                                // validity show while typing.
                                if (message.text !== '') {
                                    field.validate();
                                } else if (!form.isSubmitted) {
                                    // Deleting the message drops its error; the empty field is
                                    // reported on blur or submit.
                                    field.clearError();
                                }
                            }}
                            error={field.renderError()}
                            isCompleted={form.isSubmitSuccessful}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                </EvoluField>
                <EvoluField form={form} name="signature">
                    {field => (
                        <SignVerifySignature
                            value={field.value}
                            onBlur={field.onBlur}
                            onChange={field.onChange}
                            error={field.renderError()}
                            page="verify"
                            isCompleted={form.isSubmitSuccessful}
                            hasFailedVerification={hasFailedVerification}
                        />
                    )}
                </EvoluField>
            </SignVerifyForm>
        );
    };
