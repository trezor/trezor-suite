import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { findToken } from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

const isPositive = (amount: string | undefined) => new BigNumber(amount ?? '0').gt(0);

/** Whether the account holds some of the asset: the coin itself, or the token of `contractAddress`. */
export const isAccountHoldingAsset = (account: Account, contractAddress?: TokenAddress) =>
    contractAddress === undefined
        ? isPositive(account.balance)
        : isPositive(findToken(account.tokens, contractAddress)?.balance);
