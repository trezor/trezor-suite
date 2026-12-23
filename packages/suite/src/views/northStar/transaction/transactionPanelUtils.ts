import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

export type TransactionParty = {
    address: string | undefined;
    /** The address belongs to the account the transaction is listed under. */
    isOwn: boolean;
};

export type TransactionParties = {
    from: TransactionParty;
    to: TransactionParty;
};

type GetTransactionPartiesParams = {
    transaction: WalletAccountTransaction;
    /** Networks with one address per account use it as the account's descriptor. */
    accountAddress: string | undefined;
};

const isSameAddress = (left: string | undefined, right: string | undefined) =>
    left !== undefined && left.toLowerCase() === right?.toLowerCase();

/**
 * Who sent and who received. A token transfer names both ends itself; otherwise the first input
 * and the first addressed output do. Which end is the user's own follows from the transaction's
 * direction, because a Bitcoin account has many addresses and none of them is "the" address.
 */
export const getTransactionParties = ({
    transaction,
    accountAddress,
}: GetTransactionPartiesParams): TransactionParties => {
    const [tokenTransfer] = transaction.tokens;
    const fromAddress = tokenTransfer?.from ?? transaction.details.vin[0]?.addresses?.[0];
    const toAddress =
        tokenTransfer?.to ??
        transaction.targets.find(target => target.isAddress)?.addresses?.[0] ??
        transaction.details.vout[0]?.addresses?.[0];

    const isOutgoing = transaction.type === 'sent' || transaction.type === 'self';
    const isIncoming = transaction.type === 'recv' || transaction.type === 'self';

    return {
        from: {
            address: fromAddress,
            isOwn: isSameAddress(fromAddress, accountAddress) || isOutgoing,
        },
        to: {
            address: toAddress,
            isOwn: isSameAddress(toAddress, accountAddress) || (isIncoming && !isOutgoing),
        },
    };
};
