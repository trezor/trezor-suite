import { type Account } from '@suite-common/wallet-types';
import { tryGetAccountIdentity } from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type TokenInfo } from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import { getWrappedNativeAddress } from '@trezor/network-ethereum-suite-common';
import { scheduleAction } from '@trezor/utils';

const WRAPPED_NATIVE_TOKEN_FETCH_TIMEOUT_MS = 15_000;

type FetchWrappedNativeTokenInfoParams = {
    account: Account;
};

/**
 * Fetches the wrapped-native token (e.g. WETH) of the account's network with its current on-chain
 * balance from the blockchain backend. Returns null when the network has no wrapped-native token
 * or the backend does not report it.
 */
export const fetchWrappedNativeTokenInfo = async ({
    account,
}: FetchWrappedNativeTokenInfoParams): Promise<TokenInfo | null> => {
    const wrappedNativeContract = getWrappedNativeAddress(account.symbol);

    if (!wrappedNativeContract) {
        return null;
    }

    const response = await scheduleAction(
        () =>
            TrezorBlockchain.getAccountInfo({
                coin: asCoinSymbol(account.symbol),
                identity: tryGetAccountIdentity(account),
                descriptor: account.descriptor,
                details: 'tokenBalances',
                contractFilter: wrappedNativeContract,
            }),
        { timeout: WRAPPED_NATIVE_TOKEN_FETCH_TIMEOUT_MS },
    );

    if (!response.success) {
        return null;
    }

    return (
        response.payload.tokens?.find(
            token => token.contract.toLowerCase() === wrappedNativeContract.toLowerCase(),
        ) ?? null
    );
};
