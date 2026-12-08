import { type FunctionComponent } from 'react';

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
    type BitcoinVerifyDep,
    bitcoinValidator,
    isBitcoinLikeSignature,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinLikeAddress, type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';
import { EvoluField, createEvoluForm, submitMeta } from '@trezor/tanstack-form';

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

export type BitcoinVerifyComponentDeps = BitcoinVerifyDep & SignVerifyReporterDep;

export type BitcoinVerifyComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinVerifyComponent =
    (deps: BitcoinVerifyComponentDeps): BitcoinVerifyComponent =>
    ({ networkSymbol }) => {
        const bitcoinVerifyForm = createBitcoinVerifyForm(networkSymbol);

        const form = bitcoinVerifyForm.useForm({
            defaultValues: DEFAULT_VALUES,
            mode: 'submit',
            reValidateMode: 'change',
            onSubmitMeta: submitMeta<WaitForDevice>(),
            onSubmit: async ({ value, meta: waitForDevice }) => {
                if (waitForDevice === undefined) {
                    return { type: 'DeviceCancelled' as const };
                }

                const readyDevice = await waitForDevice();

                if (readyDevice === null) {
                    // Backing out of the device prompt leaves the form as it was.
                    return { type: 'DeviceCancelled' as const };
                }

                if (!readyDevice.success) {
                    deps.signVerifyReporter.reportVerify(
                        { networkSymbol, hex: value.message.hex },
                        readyDevice,
                    );

                    return readyDevice.error;
                }

                const result = await deps.bitcoinVerify(
                    { networkSymbol, device: readyDevice.payload },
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
                page="verify"
                isCompleted={form.isSubmitSuccessful}
                hasFailedVerification={hasFailedVerification}
                isSubmitting={form.isSubmitting}
                getSubmitHandler={waitForDevice => () => form.handleSubmit(waitForDevice)}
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
                            onChange={field.onChange}
                            error={field.renderError()}
                            page="verify"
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
