import { getPreferredReceiveAccountKey, getUnusedAddressFromAccount } from '@suite-common/trading';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { getAccountAddresses } from '@suite-common/wallet-utils';

import { type TradingFormReceive } from './receiveTypes';

type GetReceiveAccountKeyParams = {
    receive: TradingFormReceive | undefined;
    receiveAccounts: Account[];
    persistedAccountKey?: AccountKey;
    walletSelectedAccountKey?: AccountKey;
};

export const getReceiveAccountKey = ({
    receive,
    receiveAccounts,
    persistedAccountKey,
    walletSelectedAccountKey,
}: GetReceiveAccountKeyParams): AccountKey | undefined => {
    if (receive?.type === 'external') {
        return undefined;
    }

    return getPreferredReceiveAccountKey({
        receiveAccounts,
        chosenAccountKey: receive?.accountKey,
        persistedAccountKey,
        walletSelectedAccountKey,
    });
};

const isAccountAddress = (account: Account, address: string) =>
    getAccountAddresses(account).some(accountAddress => accountAddress.address === address);

type GetReceiveAddressParams = {
    receive: TradingFormReceive | undefined;
    receiveAccount: Account | null;
    canUseExternalAddress: boolean;
};

export const getReceiveAddress = ({
    receive,
    receiveAccount,
    canUseExternalAddress,
}: GetReceiveAddressParams): string | undefined => {
    if (receive?.type === 'external') {
        return canUseExternalAddress ? receive.address : undefined;
    }

    if (!receiveAccount) {
        return undefined;
    }

    const chosenAddress = receive?.accountKey === receiveAccount.key ? receive.address : undefined;

    if (chosenAddress && isAccountAddress(receiveAccount, chosenAddress)) {
        return chosenAddress;
    }

    return getUnusedAddressFromAccount(receiveAccount).address;
};

export const getReceiveExtraField = (receive: TradingFormReceive | undefined) =>
    receive?.type === 'external' ? receive.extraField : undefined;
