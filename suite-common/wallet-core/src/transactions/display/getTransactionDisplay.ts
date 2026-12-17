import { isPending } from '@suite-common/wallet-utils';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import {
    getErc20ApproveSpender,
    getInstantStakeType,
    isStakeTypeTx,
} from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { getStellarOperationLabel } from '@trezor/network-stellar/constants';
import { BigNumber } from '@trezor/utils';

import { getTransactionDisplayAmountLines } from './getTransactionDisplayAmountLines';
import { getEvmContractAddress, getTransactionDisplayKind } from './getTransactionDisplayKind';
import { EVERSTAKE_PROTOCOL_NAME, getKnownEvmContractName } from './knownProtocols';
import {
    type TransactionDisplay,
    type TransactionDisplayAmountTreatment,
    type TransactionDisplayIcon,
    type TransactionDisplayKind,
} from './transactionDisplayTypes';

const KIND_ICONS: Record<TransactionDisplayKind, TransactionDisplayIcon> = {
    received: 'arrowDown',
    sent: 'arrowUp',
    sentToSelf: 'arrowURightDown',
    cancelled: 'arrowURightDown',
    swap: 'arrowsDownUp',
    wrap: 'arrowsDownUp',
    unwrap: 'arrowsDownUp',
    stake: 'piggyBank',
    unstake: 'piggyBank',
    claim: 'piggyBank',
    vote: 'piggyBank',
    approve: 'fileCode',
    revoke: 'fileCode',
    contractCall: 'fileCode',
    contractDeployment: 'fileCode',
    coinjoin: 'shuffle',
    stellarOperation: 'arrowURightDown',
    unknown: 'questionSimple',
    failed: 'x',
};

const KIND_AMOUNT_TREATMENTS: Record<TransactionDisplayKind, TransactionDisplayAmountTreatment> = {
    received: 'signed',
    sent: 'signed',
    swap: 'signed',
    wrap: 'signed',
    unwrap: 'signed',
    stake: 'signed',
    claim: 'signed',
    coinjoin: 'signed',
    sentToSelf: 'neutral',
    unstake: 'neutral',
    approve: 'neutral',
    revoke: 'neutral',
    failed: 'struckThrough',
    cancelled: 'hidden',
    vote: 'hidden',
    contractCall: 'hidden',
    contractDeployment: 'hidden',
    stellarOperation: 'hidden',
    unknown: 'hidden',
};

const getProtocol = (transaction: WalletAccountTransaction, kind: TransactionDisplayKind) => {
    const { ethereumSpecific } = transaction;

    if (kind === 'approve' || kind === 'revoke') {
        return getKnownEvmContractName(getErc20ApproveSpender(ethereumSpecific?.data));
    }

    // The stake, unstake and claim method ids are those of Everstake's pool contract.
    if (isStakeTypeTx(ethereumSpecific?.parsedData?.methodId)) {
        return EVERSTAKE_PROTOCOL_NAME;
    }

    return getKnownEvmContractName(getEvmContractAddress(transaction));
};

const getMethod = ({ ethereumSpecific, stellarSpecific }: WalletAccountTransaction) => {
    const evmMethod = ethereumSpecific?.parsedData?.name;

    // A plain token transfer is a send, not a contract method worth naming.
    if (evmMethod !== undefined && evmMethod !== 'Transfer') {
        return evmMethod;
    }

    const stellarMethod = stellarSpecific?.contractCall?.functionName;

    return stellarMethod !== undefined && stellarMethod !== 'transfer' ? stellarMethod : undefined;
};

const getInstantStake = (transaction: WalletAccountTransaction) => {
    const instantStakeType = transaction.internalTransfers
        .map(transfer => getInstantStakeType(transfer, transaction.descriptor, transaction.symbol))
        .find(stakeType => stakeType === 'stake' || stakeType === 'unstake');

    return instantStakeType === 'stake' || instantStakeType === 'unstake'
        ? instantStakeType
        : undefined;
};

const getTronVotes = ({ tronSpecific }: WalletAccountTransaction) => {
    const votes = tronSpecific?.votes;

    if (tronSpecific?.contractType !== 'VoteWitnessContract' || !votes?.length) {
        return undefined;
    }

    return votes.reduce((sum, vote) => sum.plus(vote.count ?? '0'), new BigNumber(0)).toFixed();
};

export type GetTransactionDisplayParams = {
    transaction: WalletAccountTransaction;
    /** The phishing detector's verdict; a suspicious transaction keeps its kind and gains an overlay. */
    isSuspicious?: boolean;
    /** The account's tokens, to name the token of an approval and format its allowance. */
    accountTokens?: readonly TokenInfo[];
};

/**
 * Everything a surface needs to show a transaction: the list row, the detail header and the
 * notification all render this, so the same transaction never looks different in two places.
 */
export const getTransactionDisplay = ({
    transaction,
    isSuspicious = false,
    accountTokens = [],
}: GetTransactionDisplayParams): TransactionDisplay => {
    const kind = getTransactionDisplayKind(transaction);
    const amountLines = getTransactionDisplayAmountLines({ transaction, kind, accountTokens });
    // Cardano staking amounts come from its certificates (the deposit, the withdrawal), not from
    // the transfers of the transaction, which only pay the fee to the account itself.
    const isCardanoStaking =
        !!transaction.cardanoSpecific && ['stake', 'unstake', 'claim'].includes(kind);

    return {
        kind,
        icon: isSuspicious ? 'ghost' : KIND_ICONS[kind],
        intent: isSuspicious || kind === 'failed' ? 'critical' : 'neutral',
        isPending: isPending(transaction),
        isSuspicious,
        badgeAsset: isSuspicious
            ? undefined
            : (amountLines[0]?.asset ?? { networkSymbol: transaction.symbol }),
        amountLines,
        amountTreatment: isCardanoStaking ? 'hidden' : KIND_AMOUNT_TREATMENTS[kind],
        protocol: getProtocol(transaction, kind),
        method: getMethod(transaction),
        instantStakeType: getInstantStake(transaction),
        stellarOperationLabel:
            kind === 'stellarOperation' && transaction.stellarSpecific
                ? getStellarOperationLabel(transaction.stellarSpecific)
                : undefined,
        tronContractType: transaction.tronSpecific?.contractType,
        tronVotes: getTronVotes(transaction),
    };
};
