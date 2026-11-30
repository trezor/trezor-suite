import { type FunctionComponent } from 'react';

import {
    type SignVerifyMessageValue,
    type SignVerifyPage,
    SignVerifySubmitError,
    createAddressSchema,
    createSignatureSchema,
    messageSchema,
    signVerifyFormOptions,
    useSignVerifyForm,
} from '@suite/sign-verify';
import { type SignVerifyReporterDep, getReadyDevice } from '@suite-common/sign-verify';
import {
    type VerifyBitcoinMessageDep,
    bitcoinValidator,
    isBitcoinLikeSignature,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinLikeAddress, type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { z } from '@trezor/zod';

type BitcoinVerifyValues = {
    address: string;
    message: SignVerifyMessageValue;
    signature: string;
};

const DEFAULT_VALUES: BitcoinVerifyValues = {
    address: '',
    message: { text: '', hex: false },
    signature: '',
};

// The form keeps the typed strings, the submitted values are the validated Bitcoin types.
const createBitcoinVerifySchema = (networkSymbol: BitcoinNetworkSymbol) =>
    z.object({
        address: createAddressSchema((value): value is BitcoinLikeAddress =>
            bitcoinValidator.isAddressValid(networkSymbol, value),
        ),
        message: messageSchema,
        signature: createSignatureSchema(isBitcoinLikeSignature),
    });

export type BitcoinVerifyComponentDeps = VerifyBitcoinMessageDep & SignVerifyReporterDep;

type BitcoinVerifyComponentProps = SignVerifyProps<BitcoinNetworkSymbol> & {
    onPageChange: (page: SignVerifyPage) => void;
};

export type BitcoinVerifyComponent = FunctionComponent<BitcoinVerifyComponentProps>;

export const createBitcoinVerifyComponent =
    (deps: BitcoinVerifyComponentDeps): BitcoinVerifyComponent =>
    ({ networkSymbol, onPageChange }) => {
        const schema = createBitcoinVerifySchema(networkSymbol);
        const form = useSignVerifyForm({
            ...signVerifyFormOptions,
            defaultValues: DEFAULT_VALUES,
            validators: { onDynamic: schema },
            onSubmit: async ({ value, meta: { device } }) => {
                const { address, message, signature } = schema.parse(value);
                const readyDevice = getReadyDevice(device, 'verifyMessage');
                const result = readyDevice.success
                    ? await deps.verifyBitcoinMessage(networkSymbol, {
                          device: readyDevice.payload,
                          address,
                          message: message.text,
                          signature,
                          hex: message.hex,
                      })
                    : readyDevice;
                deps.signVerifyReporter.reportVerify(
                    { symbol: networkSymbol, hex: message.hex },
                    result,
                );

                if (!result.success) {
                    throw new SignVerifySubmitError(result.error.type);
                }
            },
        });

        return (
            <form.AppForm>
                <form.SignVerifyForm page="verify" onPageChange={onPageChange}>
                    <form.AppField name="address">
                        {field => <field.SignVerifyAddressInput />}
                    </form.AppField>
                    <form.AppField name="message">
                        {field => <field.SignVerifyMessage />}
                    </form.AppField>
                    <form.AppField name="signature">
                        {field => <field.SignVerifySignature page="verify" />}
                    </form.AppField>
                </form.SignVerifyForm>
            </form.AppForm>
        );
    };
