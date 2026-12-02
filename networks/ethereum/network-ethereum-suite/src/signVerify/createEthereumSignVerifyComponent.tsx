import { type FunctionComponent, useState } from 'react';

import { type SignVerifyPage } from '@suite-common/sign-verify';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

import {
    type EthereumSignComponentDeps,
    createEthereumSignComponent,
} from './createEthereumSignComponent';
import {
    type EthereumVerifyComponentDeps,
    createEthereumVerifyComponent,
} from './createEthereumVerifyComponent';

export type EthereumSignVerifyComponentDeps = EthereumSignComponentDeps &
    EthereumVerifyComponentDeps;

export type EthereumSignVerifyComponent = FunctionComponent<SignVerifyProps<EthereumNetworkSymbol>>;

export const createEthereumSignVerifyComponent = (
    deps: EthereumSignVerifyComponentDeps,
): EthereumSignVerifyComponent => {
    const EthereumSign = createEthereumSignComponent(deps);
    const EthereumVerify = createEthereumVerifyComponent(deps);

    return ({ networkSymbol, account, device }) => {
        const [page, setPage] = useState<SignVerifyPage>('sign');

        return page === 'sign' ? (
            <EthereumSign
                networkSymbol={networkSymbol}
                account={account}
                device={device}
                onPageChange={setPage}
            />
        ) : (
            <EthereumVerify
                networkSymbol={networkSymbol}
                account={account}
                device={device}
                onPageChange={setPage}
            />
        );
    };
};
