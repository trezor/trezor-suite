import { type FunctionComponent, useState } from 'react';

import { type SignVerifyPage } from '@suite-common/sign-verify';
import { type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

import {
    type BitcoinSignComponentDeps,
    createBitcoinSignComponent,
} from './createBitcoinSignComponent';
import {
    type BitcoinVerifyComponentDeps,
    createBitcoinVerifyComponent,
} from './createBitcoinVerifyComponent';

export type BitcoinSignVerifyComponentDeps = BitcoinSignComponentDeps & BitcoinVerifyComponentDeps;

export type BitcoinSignVerifyComponent = FunctionComponent<SignVerifyProps<BitcoinNetworkSymbol>>;

export const createBitcoinSignVerifyComponent = (
    deps: BitcoinSignVerifyComponentDeps,
): BitcoinSignVerifyComponent => {
    const BitcoinSign = createBitcoinSignComponent(deps);
    const BitcoinVerify = createBitcoinVerifyComponent(deps);

    return ({ networkSymbol, account, device }) => {
        const [page, setPage] = useState<SignVerifyPage>('sign');

        return page === 'sign' ? (
            <BitcoinSign
                networkSymbol={networkSymbol}
                account={account}
                device={device}
                onPageChange={setPage}
            />
        ) : (
            <BitcoinVerify
                networkSymbol={networkSymbol}
                account={account}
                device={device}
                onPageChange={setPage}
            />
        );
    };
};
