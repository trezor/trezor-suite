import { type TokenAddress } from '@suite-common/tokens';
import { type AccountKey } from '@suite-common/wallet-types';

export type AccountGraphInstanceId =
    `account:${AccountKey}` | `account:${AccountKey}:token:${TokenAddress}`;
export type GraphInstanceId = AccountGraphInstanceId;

type GetAccountGraphInstanceIdParams = {
    accountKey: AccountKey;
    tokenContract?: TokenAddress;
};

export const getAccountGraphInstanceId = ({
    accountKey,
    tokenContract,
}: GetAccountGraphInstanceIdParams): AccountGraphInstanceId => {
    if (tokenContract) {
        return `account:${accountKey}:token:${tokenContract}`;
    }

    return `account:${accountKey}`;
};
