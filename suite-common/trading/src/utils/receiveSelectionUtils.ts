import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { getAccountAddresses } from '@suite-common/wallet-utils';

import { getPreferredReceiveAccountKey } from './receiveAccountUtils';
import { type ReceiveSelection } from '../types/receiveSelection';
import { getUnusedAddressFromAccount } from '../utils';

type GetReceiveAccountKeyParams = {
    receive: ReceiveSelection | undefined;
    receiveAccounts: Account[];
    formAccountKey?: AccountKey;
    walletSelectedAccountKey?: AccountKey;
};

export const getReceiveAccountKey = ({
    receive,
    receiveAccounts,
    formAccountKey,
    walletSelectedAccountKey,
}: GetReceiveAccountKeyParams): AccountKey | undefined => {
    if (receive?.type === 'external') {
        return undefined;
    }

    return getPreferredReceiveAccountKey({
        receiveAccounts,
        chosenAccountKey: receive?.accountKey,
        persistedAccountKey: formAccountKey,
        walletSelectedAccountKey,
    });
};

const isAccountAddress = (account: Account, address: string) =>
    getAccountAddresses(account).some(accountAddress => accountAddress.address === address);

type GetReceiveAddressParams = {
    receive: ReceiveSelection | undefined;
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

export const getSelectedReceiveAccountKey = (receive: ReceiveSelection | undefined) =>
    receive?.type === 'account' ? receive.accountKey : undefined;

export const getReceiveExtraField = (receive: ReceiveSelection | undefined) =>
    receive?.type === 'external' ? receive.extraField : undefined;
