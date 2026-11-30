import { type FunctionComponent } from 'react';

import {
    type SignVerifyMessageValue,
    type SignVerifyPage,
    SignVerifySubmitError,
    createAddressSchema,
    messageSchema,
    requiredStringSchema,
    signVerifyFormOptions,
    useSignVerifyForm,
} from '@suite/sign-verify';
import { type SignVerifyReporterDep, getReadyDevice } from '@suite-common/sign-verify';
import {
    type VerifyEthereumMessageDep,
    ethereumValidator,
} from '@trezor/network-ethereum-suite-common';
import {
    type EthereumLikeAddress,
    type EthereumNetworkSymbol,
} from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { z } from '@trezor/zod';

type EthereumVerifyValues = {
    address: string;
    message: SignVerifyMessageValue;
    signature: string;
};

const DEFAULT_VALUES: EthereumVerifyValues = {
    address: '',
    message: { text: '', hex: false },
    signature: '',
};

const createEthereumVerifySchema = (networkSymbol: EthereumNetworkSymbol) =>
    z.object({
        address: createAddressSchema((value): value is EthereumLikeAddress =>
            ethereumValidator.isAddressValid(networkSymbol, value),
        ),
        message: messageSchema,
        signature: requiredStringSchema,
    });

export type EthereumVerifyComponentDeps = VerifyEthereumMessageDep & SignVerifyReporterDep;

type EthereumVerifyComponentProps = SignVerifyProps<EthereumNetworkSymbol> & {
    onPageChange: (page: SignVerifyPage) => void;
};

export type EthereumVerifyComponent = FunctionComponent<EthereumVerifyComponentProps>;

export const createEthereumVerifyComponent =
    (deps: EthereumVerifyComponentDeps): EthereumVerifyComponent =>
    ({ networkSymbol, onPageChange }) => {
        const schema = createEthereumVerifySchema(networkSymbol);
        const form = useSignVerifyForm({
            ...signVerifyFormOptions,
            defaultValues: DEFAULT_VALUES,
            validators: { onDynamic: schema },
            onSubmit: async ({ value, meta: { device } }) => {
                const { address, message, signature } = schema.parse(value);
                const readyDevice = getReadyDevice(device, 'verifyMessage');
                const result = readyDevice.success
                    ? await deps.verifyEthereumMessage({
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
