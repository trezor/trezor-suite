import { type TokenAddress } from '@suite-common/tokens';
import { type AccountKey } from '@suite-common/wallet-types';
import { type Output } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

/** What is known about a move when Suite's send form is opened for it. */
export type MoveInFlightStart = {
    toAccountId: MultichainAccountId;
    sourceAccountKey: AccountKey;
    destinationAddress: string;
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
};

/** What was sent, in the asset's main units, as Suite's own "sent" notice reports it. */
export type MoveSent = {
    amount: string;
    symbol: string;
};

/**
 * A move that was handed over to Suite's send form and has not ended yet. It is kept for the
 * session only: it holds an address of the wallet.
 */
export type MoveInFlight = MoveInFlightStart & {
    /** The send form was on screen, so leaving it means the move was given up. */
    hasReachedSendForm: boolean;
    /** The transaction last put up for review still goes to the move's destination. */
    isDestinationReviewed: boolean;
    sent: MoveSent | null;
};

const EVM_ADDRESS_PREFIX = '0x';

/** EVM addresses differ in letter case between their checksummed and plain forms. */
export const isSameAddress = (left: string, right: string) =>
    left === right ||
    (left.startsWith(EVM_ADDRESS_PREFIX) && left.toLowerCase() === right.toLowerCase());

type ReviewedOutput = Pick<Output, 'type' | 'address' | 'resolvedAddress' | 'token'>;

type IsMoveUnderReviewParams = {
    move: MoveInFlightStart;
    outputs: readonly ReviewedOutput[];
};

/**
 * Whether the transaction put up for review is still the move: one payment, of the same asset, to
 * the destination account's address. The send form can be edited after it was prefilled.
 */
export const isMoveUnderReview = ({ move, outputs }: IsMoveUnderReviewParams) => {
    const [payment, ...otherOutputs] = outputs;

    if (payment === undefined || otherOutputs.length > 0 || payment.type !== 'payment') {
        return false;
    }

    return (
        isSameAddress(payment.resolvedAddress ?? payment.address, move.destinationAddress) &&
        (payment.token ?? undefined)?.toLowerCase() === move.contractAddress?.toLowerCase()
    );
};
