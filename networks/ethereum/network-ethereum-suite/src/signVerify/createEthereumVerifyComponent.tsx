import { type FunctionComponent } from 'react';
import { useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import {
    SignVerifyAddressInput,
    SignVerifyMessage,
    type SignVerifyMessageValue,
    type SignVerifyPage,
    SignVerifySignature,
    SignVerifyVerifyForm,
    createAddressSchema,
    messageSchema,
    requiredStringSchema,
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
        const form = useForm<EthereumVerifyValues>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver: zodResolver(createEthereumVerifySchema(networkSymbol)),
            defaultValues: DEFAULT_VALUES,
        });

        return (
            <SignVerifyVerifyForm
                form={form}
                onPageChange={onPageChange}
                verify={async ({ address, message: { text: message, hex }, signature }, device) => {
                    const readyDevice = getReadyDevice(device, 'verifyMessage');
                    const result = readyDevice.success
                        ? await deps.verifyEthereumMessage({
                              device: readyDevice.payload,
                              address,
                              message,
                              signature,
                              hex,
                          })
                        : readyDevice;
                    deps.signVerifyReporter.reportVerify({ symbol: networkSymbol, hex }, result);

                    return result;
                }}
            >
                <SignVerifyAddressInput form={form} name="address" />
                <SignVerifyMessage form={form} name="message" />
                <SignVerifySignature form={form} name="signature" page="verify" />
            </SignVerifyVerifyForm>
        );
    };
