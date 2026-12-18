import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import type { TokenInfo } from '@trezor/blockchain-link-types';
import { solanaUtils } from '@trezor/blockchain-link-utils';
import { type SolanaComposeTransaction, asCoinSymbol } from '@trezor/connect-common';
import type { SignTransactionAccount } from '@trezor/network-module-suite-common-types';
import type { SolanaNetworkSymbol } from '@trezor/network-solana-types';

export const getTokenTransferInfo = async (
    deps: GetTrezorBlockchainDep<'getAccountInfo'>,
    symbol: SolanaNetworkSymbol | SignTransactionAccount['symbol'],
    account: Pick<SignTransactionAccount, 'deviceState'>,
    tokenInfo: TokenInfo | undefined,
    descriptor: string | undefined,
    serialized: boolean,
) => {
    if (!tokenInfo) {
        return { success: true as const, payload: undefined };
    }

    const payload: SolanaComposeTransaction['tokenTransfer'] = {
        mint: tokenInfo.contract,
        program: solanaUtils.tokenStandardToTokenProgramName(tokenInfo.standard),
        decimals: tokenInfo.decimals,
        accounts: tokenInfo.accounts ?? [],
        recipientAccountOwner: null,
        recipientTokenAccounts: [],
    };

    if (!descriptor || serialized) {
        return { success: true as const, payload };
    }

    const recipientAccountInfo = await deps.getTrezorBlockchain().getAccountInfo({
        descriptor,
        coin: asCoinSymbol(symbol),
        identity: account.deviceState,
    });

    if (!recipientAccountInfo.success) {
        return recipientAccountInfo;
    }

    const recipientAccountOwner = recipientAccountInfo.payload.misc?.owner ?? null;
    const recipientTokenAccounts =
        recipientAccountInfo.payload.tokens?.find(t => t.contract === tokenInfo.contract)
            ?.accounts ?? [];

    return {
        success: true as const,
        payload: { ...payload, recipientAccountOwner, recipientTokenAccounts },
    };
};
