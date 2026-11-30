import { type FunctionComponent } from 'react';
import { useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import {
    SignVerifyAddressSelect,
    SignVerifyMessage,
    type SignVerifyMessageValue,
    type SignVerifyPage,
    SignVerifySignForm,
    SignVerifySignature,
    messageSchema,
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
    address: string;
    message: SignVerifyMessageValue;
    signature: string;
};

const ethereumSignSchema = z.object({
    path: z.string(),
    address: z.string(),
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
        const accountAddress = { path: account.path, address: account.descriptor };
        const addressGroups: SignAddressGroup[] = [{ addresses: [accountAddress] }];

        const form = useForm<EthereumSignValues>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver: zodResolver(ethereumSignSchema),
            defaultValues: { ...accountAddress, message: { text: '', hex: false }, signature: '' },
        });

        return (
            <SignVerifySignForm
                form={form}
                onPageChange={onPageChange}
                sign={async ({ message: { text: message, hex } }, device) => {
                    const readyDevice = getReadyDevice(device, 'signMessage');
                    const result = readyDevice.success
                        ? await deps.signEthereumMessage({
                              device: readyDevice.payload,
                              path: account.path,
                              message,
                              hex,
                          })
                        : readyDevice;
                    deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex }, result);

                    if (result.success) {
                        form.setValue('signature', result.payload.signature);
                    }

                    return result;
                }}
            >
                <SignVerifyAddressSelect
                    form={form}
                    pathName="path"
                    addressName="address"
                    addressGroups={addressGroups}
                    isFixed
                />
                <SignVerifyMessage form={form} name="message" />
                <SignVerifySignature form={form} name="signature" page="sign" />
            </SignVerifySignForm>
        );
    };
