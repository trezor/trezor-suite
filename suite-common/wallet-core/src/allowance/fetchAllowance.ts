import { asAmountSubunit } from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { asCoinSymbol } from '@trezor/connect-common';
import { Calldata } from '@trezor/network-ethereum-suite-common';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber, scheduleAction } from '@trezor/utils';

const ALLOWANCE_FETCH_TIMEOUT_MS = 15_000;

type FetchAllowanceParams = {
    owner: string;
    spender: string;
    tokenContractAddress: string;
    coin: NetworkSymbol;
};

export const fetchAllowance = async ({
    owner,
    spender,
    tokenContractAddress,
    coin,
}: FetchAllowanceParams) => {
    const { data } = Calldata.evm.erc20.allowance.encode({ owner, spender });

    if (!data) {
        throw new Error('Allowance calldata could not be built.');
    }

    const response = await scheduleAction(
        () =>
            TrezorBlockchain.evmRpcCall({
                coin: asCoinSymbol(coin),
                from: owner,
                to: tokenContractAddress,
                data,
            }),
        { timeout: ALLOWANCE_FETCH_TIMEOUT_MS },
    );

    if (!response.success) {
        throw new Error(response.error.message);
    }

    return asAmountSubunit(new BigNumber(BigInt(response.payload.data).toString()));
};
