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
    createSignatureSchema,
    messageSchema,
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

type BitcoinVerifyOutput = z.output<ReturnType<typeof createBitcoinVerifySchema>>;

export type BitcoinVerifyComponentDeps = VerifyBitcoinMessageDep & SignVerifyReporterDep;

type BitcoinVerifyComponentProps = SignVerifyProps<BitcoinNetworkSymbol> & {
    onPageChange: (page: SignVerifyPage) => void;
};

export type BitcoinVerifyComponent = FunctionComponent<BitcoinVerifyComponentProps>;

export const createBitcoinVerifyComponent =
    (deps: BitcoinVerifyComponentDeps): BitcoinVerifyComponent =>
    ({ networkSymbol, onPageChange }) => {
        const form = useForm<BitcoinVerifyValues, unknown, BitcoinVerifyOutput>({
            mode: 'onBlur',
            reValidateMode: 'onChange',
            resolver: zodResolver(createBitcoinVerifySchema(networkSymbol)),
            defaultValues: DEFAULT_VALUES,
        });

        return (
            <SignVerifyVerifyForm
                form={form}
                onPageChange={onPageChange}
                verify={async ({ address, message: { text: message, hex }, signature }, device) => {
                    const readyDevice = getReadyDevice(device, 'verifyMessage');
                    const result = readyDevice.success
                        ? await deps.verifyBitcoinMessage(networkSymbol, {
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
