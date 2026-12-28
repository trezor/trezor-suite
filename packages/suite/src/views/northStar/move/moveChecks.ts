import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

// What an account must receive in its first transaction to exist on its network, in the coin's
// main units. Suite has no shared constants for these yet, so they need the network owners'
// confirmation before this leaves the proof of concept.
const MINIMUM_FIRST_AMOUNTS: Partial<Record<Account['networkType'], string>> = {
    // Two base reserves of 0.5 XLM.
    stellar: '1',
    // The base reserve since December 2024.
    ripple: '1',
    // The rent-exempt minimum of a plain account.
    solana: '0.00089088',
};

// Networks where the sender pays extra the first time a recipient gets a token: Tron spends
// roughly double the energy, Solana pays the rent of the recipient's token account.
const FIRST_TOKEN_MOVE_COSTS_MORE: readonly Account['networkType'][] = ['tron', 'solana'];

// Ordinals and Runes live on Bitcoin only.
const BITCOIN_SYMBOL = 'btc';

// Suite has no handling of the transfer fee a Token-2022 token can charge.
const TOKEN_2022_STANDARD = 'SPL-2022';

export type MoveBlockReason =
    /** The destination has no account on this network in Suite yet. */
    | 'destination-network-missing'
    /** A token can only move if the source holds some of the network's coin for the fee. */
    | 'no-coin-for-fee'
    /** The destination does not exist on its network yet and the amount would not create it. */
    | 'below-minimum-first-amount'
    /** A Stellar asset cannot arrive in an account that has not opted in to it. */
    | 'destination-trustline-missing'
    | 'nothing-to-move'
    | 'amount-above-spendable';

export type MoveWarning =
    /** The first move of a token to an account costs more than later ones. */
    | 'first-token-move-costs-more'
    /** A Cardano token cannot travel without some ADA in the same output. */
    | 'token-carries-coin'
    /** The destination is created by this move, so the amount has a lower limit. */
    | 'first-move-has-minimum'
    /** Suite cannot tell bitcoin that carries Ordinals or Runes from plain bitcoin. */
    | 'bitcoin-may-carry-inscriptions'
    /** A Token-2022 token can keep a transfer fee of its own, so less arrives than was sent. */
    | 'token-may-charge-transfer-fee';

export type MoveCheck =
    | { status: 'ok'; warnings: MoveWarning[]; minimumAmount?: string }
    | { status: 'blocked'; reason: MoveBlockReason; minimumAmount?: string };

type CheckMoveParams = {
    source: Account;
    /** Undefined when the destination has no account on the network in Suite. */
    destination: Account | undefined;
    contractAddress: TokenAddress | undefined;
    /** In the asset's main units. Left out while the user has not typed one. */
    amount?: string;
};

const isSameContract = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();

const findToken = (account: Account, contractAddress: TokenAddress) =>
    account.tokens?.find(token => isSameContract(token.contract, contractAddress));

type GetSpendableAmountParams = {
    account: Account;
    contractAddress: TokenAddress | undefined;
};

/**
 * What can leave the account now, in the asset's main units. For a coin that is the available
 * balance, which already leaves out what is staked or kept as a reserve.
 */
export const getSpendableAmount = ({ account, contractAddress }: GetSpendableAmountParams) =>
    new BigNumber(
        contractAddress === undefined
            ? formatNetworkAmount(account.availableBalance, account.symbol)
            : (findToken(account, contractAddress)?.balance ?? '0'),
    );

/**
 * Decides whether an asset can move from one of the user's network accounts to another before
 * anything is signed. A move is an ordinary send, so everything here could also fail on the
 * network; checking first turns a failed transaction into a sentence the user can act on.
 */
export const checkMove = ({
    source,
    destination,
    contractAddress,
    amount,
}: CheckMoveParams): MoveCheck => {
    const spendable = getSpendableAmount({ account: source, contractAddress });

    if (!spendable.gt(0)) {
        return { status: 'blocked', reason: 'nothing-to-move' };
    }

    if (destination === undefined) {
        return { status: 'blocked', reason: 'destination-network-missing' };
    }

    const isToken = contractAddress !== undefined;
    const destinationHoldsToken = isToken && findToken(destination, contractAddress) !== undefined;

    if (isToken && source.networkType === 'stellar' && !destinationHoldsToken) {
        return { status: 'blocked', reason: 'destination-trustline-missing' };
    }

    // Every network Suite has tokens on charges the fee in its own coin.
    if (isToken && !new BigNumber(source.availableBalance).gt(0)) {
        return { status: 'blocked', reason: 'no-coin-for-fee' };
    }

    const typedAmount = amount === undefined || amount === '' ? undefined : new BigNumber(amount);

    if (typedAmount?.gt(spendable) === true) {
        return { status: 'blocked', reason: 'amount-above-spendable' };
    }

    const minimumAmount =
        !isToken && destination.empty ? MINIMUM_FIRST_AMOUNTS[source.networkType] : undefined;

    const isBelowMinimum = minimumAmount === undefined ? false : typedAmount?.lt(minimumAmount);

    if (isBelowMinimum === true) {
        return { status: 'blocked', reason: 'below-minimum-first-amount', minimumAmount };
    }

    const warnings: MoveWarning[] = [];

    if (minimumAmount !== undefined) {
        warnings.push('first-move-has-minimum');
    }

    if (
        isToken &&
        !destinationHoldsToken &&
        FIRST_TOKEN_MOVE_COSTS_MORE.includes(source.networkType)
    ) {
        warnings.push('first-token-move-costs-more');
    }

    if (isToken && source.networkType === 'cardano') {
        warnings.push('token-carries-coin');
    }

    if (source.symbol === BITCOIN_SYMBOL) {
        warnings.push('bitcoin-may-carry-inscriptions');
    }

    if (isToken && findToken(source, contractAddress)?.standard === TOKEN_2022_STANDARD) {
        warnings.push('token-may-charge-transfer-fee');
    }

    return { status: 'ok', warnings, minimumAmount };
};
