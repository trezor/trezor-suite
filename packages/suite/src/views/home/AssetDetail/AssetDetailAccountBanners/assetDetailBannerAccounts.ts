import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { findToken, isPositiveBalance } from '@suite-common/wallet-utils';

/** Whether the account holds some of the asset: the coin itself, or the token of `contractAddress`. */
export const isAccountHoldingAsset = (account: Account, contractAddress?: TokenAddress) =>
    isPositiveBalance(
        contractAddress === undefined
            ? account.balance
            : (findToken(account.tokens, contractAddress)?.balance ?? '0'),
    );
