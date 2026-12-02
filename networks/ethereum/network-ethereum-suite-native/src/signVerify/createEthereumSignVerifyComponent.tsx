import { type FunctionComponent } from 'react';

import { type SignVerifyReporterDep, withReadyDevice } from '@suite-common/sign-verify';
import { SignVerify } from '@suite-native/sign-verify';
import {
    type SignEthereumMessageDep,
    type VerifyEthereumMessageDep,
    ethereumValidator,
} from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';

export type EthereumSignVerifyComponentDeps = SignEthereumMessageDep &
    VerifyEthereumMessageDep &
    SignVerifyReporterDep;

export type EthereumSignVerifyComponent = FunctionComponent<SignVerifyProps<EthereumNetworkSymbol>>;

export const createEthereumSignVerifyComponent =
    (deps: EthereumSignVerifyComponentDeps): EthereumSignVerifyComponent =>
    ({ networkSymbol, account }) => (
        <SignVerify>
            <SignVerify.Tabs pages={['sign', 'verify']} />
            <SignVerify.SignForm
                defaultAddress={{ address: account.descriptor, path: account.path }}
                isPath={(value): value is string => value !== ''}
                sign={async ({ device, path, message, hex }) => {
                    const result = await withReadyDevice(device, 'signMessage', readyDevice =>
                        deps.signEthereumMessage({
                            device: readyDevice,
                            path,
                            message,
                            hex,
                        }),
                    );
                    deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex }, result);

                    return result;
                }}
            >
                <SignVerify.AddressSelect
                    addressGroups={[
                        { addresses: [{ address: account.descriptor, path: account.path }] },
                    ]}
                />
                <SignVerify.Message />
                <SignVerify.Signature />
            </SignVerify.SignForm>
            <SignVerify.VerifyForm
                isAddress={(value): value is string =>
                    ethereumValidator.isAddressValid(networkSymbol, value)
                }
                isSignature={(value): value is string => value !== ''}
                verify={async ({ device, address, message, signature, hex }) => {
                    const result = await withReadyDevice(device, 'verifyMessage', readyDevice =>
                        deps.verifyEthereumMessage({
                            device: readyDevice,
                            address,
                            message,
                            signature,
                            hex,
                        }),
                    );
                    deps.signVerifyReporter.reportVerify({ symbol: networkSymbol, hex }, result);

                    return result;
                }}
            >
                <SignVerify.AddressInput />
                <SignVerify.Message />
                <SignVerify.Signature />
            </SignVerify.VerifyForm>
        </SignVerify>
    );
