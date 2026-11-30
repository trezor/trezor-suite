import { type FunctionComponent } from 'react';

import {
    type SignVerifyMessageValue,
    type SignVerifyPage,
    SignVerifySubmitError,
    messageSchema,
    signVerifyFormOptions,
    useSignVerifyForm,
} from '@suite/sign-verify';
import {
    type SignAddressGroup,
    type SignVerifyReporterDep,
    getReadyDevice,
} from '@suite-common/sign-verify';
import { type SignEthereumMessageDep } from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';
import { z } from '@trezor/zod';

type EthereumSignValues = {
    path: string;
    message: SignVerifyMessageValue;
    signature: string;
};

const ethereumSignSchema = z.object({
    path: z.string(),
    message: messageSchema,
    signature: z.string(),
});

export type EthereumSignComponentDeps = SignEthereumMessageDep & SignVerifyReporterDep;

type EthereumSignComponentProps = SignVerifyProps<EthereumNetworkSymbol> & {
    onPageChange: (page: SignVerifyPage) => void;
};

export type EthereumSignComponent = FunctionComponent<EthereumSignComponentProps>;

export const createEthereumSignComponent =
    (deps: EthereumSignComponentDeps): EthereumSignComponent =>
    ({ networkSymbol, account, onPageChange }) => {
        // Ethereum signs with the account itself, it has no address list.
        const addressGroups: SignAddressGroup[] = [
            { addresses: [{ path: account.path, address: account.descriptor }] },
        ];
        const defaultValues: EthereumSignValues = {
            path: account.path,
            message: { text: '', hex: false },
            signature: '',
        };

        const form = useSignVerifyForm({
            ...signVerifyFormOptions,
            defaultValues,
            validators: { onDynamic: ethereumSignSchema },
            onSubmit: async ({ value, formApi, meta: { device } }) => {
                const { message } = ethereumSignSchema.parse(value);
                const readyDevice = getReadyDevice(device, 'signMessage');
                const result = readyDevice.success
                    ? await deps.signEthereumMessage({
                          device: readyDevice.payload,
                          path: account.path,
                          message: message.text,
                          hex: message.hex,
                      })
                    : readyDevice;
                deps.signVerifyReporter.reportSign(
                    { symbol: networkSymbol, hex: message.hex },
                    result,
                );

                if (!result.success) {
                    throw new SignVerifySubmitError(result.error.type);
                }
                formApi.setFieldValue('signature', result.payload.signature);
            },
        });

        return (
            <form.AppForm>
                <form.SignVerifyForm page="sign" onPageChange={onPageChange}>
                    <form.AppField name="path">
                        {field => (
                            <field.SignVerifyAddressSelect addressGroups={addressGroups} isFixed />
                        )}
                    </form.AppField>
                    <form.AppField name="message">
                        {field => <field.SignVerifyMessage />}
                    </form.AppField>
                    <form.AppField name="signature">
                        {field => <field.SignVerifySignature page="sign" />}
                    </form.AppField>
                </form.SignVerifyForm>
            </form.AppForm>
        );
    };
