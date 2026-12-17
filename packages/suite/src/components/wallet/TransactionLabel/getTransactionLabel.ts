import { type TranslationKey } from '@suite/intl';
import { type TransactionDisplay, type TransactionDisplayKind } from '@suite-common/wallet-core';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type StellarOperationLabel } from '@trezor/network-stellar/constants';

type KindLabel = {
    confirmed: TranslationKey;
    pending: TranslationKey;
};

const KIND_LABELS: Record<TransactionDisplayKind, KindLabel> = {
    received: { confirmed: 'TR_TX_LABEL_RECEIVED', pending: 'TR_TX_LABEL_RECEIVING' },
    sent: { confirmed: 'TR_TX_LABEL_SENT', pending: 'TR_TX_LABEL_SENDING' },
    sentToSelf: { confirmed: 'TR_TX_LABEL_SENT_TO_SELF', pending: 'TR_TX_LABEL_SENDING_TO_SELF' },
    cancelled: { confirmed: 'TR_TX_LABEL_CANCELLED', pending: 'TR_TX_LABEL_CANCELLING' },
    swap: { confirmed: 'TR_TX_LABEL_SWAPPED', pending: 'TR_TX_LABEL_SWAPPING' },
    wrap: { confirmed: 'TR_TX_LABEL_WRAPPED', pending: 'TR_TX_LABEL_WRAPPING' },
    unwrap: { confirmed: 'TR_TX_LABEL_UNWRAPPED', pending: 'TR_TX_LABEL_UNWRAPPING' },
    stake: { confirmed: 'TR_TX_LABEL_STAKED', pending: 'TR_TX_LABEL_STAKING' },
    unstake: { confirmed: 'TR_TX_LABEL_UNSTAKED', pending: 'TR_TX_LABEL_UNSTAKING' },
    claim: { confirmed: 'TR_TX_LABEL_CLAIMED', pending: 'TR_TX_LABEL_CLAIMING' },
    vote: { confirmed: 'TR_TX_LABEL_DELEGATED_VOTE', pending: 'TR_TX_LABEL_DELEGATING_VOTE' },
    approve: { confirmed: 'TR_TX_LABEL_APPROVED', pending: 'TR_TX_LABEL_APPROVING' },
    revoke: { confirmed: 'TR_TX_LABEL_REVOKED', pending: 'TR_TX_LABEL_REVOKING' },
    contractCall: { confirmed: 'TR_TX_LABEL_CONTRACT_CALL', pending: 'TR_TX_LABEL_CONTRACT_CALL' },
    contractDeployment: {
        confirmed: 'TR_TX_LABEL_DEPLOYED_CONTRACT',
        pending: 'TR_TX_LABEL_DEPLOYING_CONTRACT',
    },
    coinjoin: { confirmed: 'TR_TX_LABEL_COINJOIN', pending: 'TR_TX_LABEL_COINJOIN' },
    // A ledger operation is named by its own Stellar label, see getStellarOperationLabel below.
    stellarOperation: { confirmed: 'TR_TX_LABEL_UNKNOWN', pending: 'TR_TX_LABEL_UNKNOWN_PENDING' },
    unknown: { confirmed: 'TR_TX_LABEL_UNKNOWN', pending: 'TR_TX_LABEL_UNKNOWN_PENDING' },
    failed: { confirmed: 'TR_TX_LABEL_FAILED', pending: 'TR_TX_LABEL_FAILED' },
};

const STELLAR_OPERATION_LABELS: Record<StellarOperationLabel, TranslationKey> = {
    accountMerge: 'TR_STELLAR_TX_ACCOUNT_MERGE',
    claimableBalanceClaimed: 'TR_STELLAR_TX_CLAIMABLE_BALANCE_CLAIMED',
    claimableBalanceCreated: 'TR_STELLAR_TX_CLAIMABLE_BALANCE_CREATED',
    claimableBalanceOffered: 'TR_STELLAR_TX_CLAIMABLE_BALANCE_OFFERED',
    dataEntry: 'TR_STELLAR_TX_DATA_ENTRY',
    footprint: 'TR_STELLAR_TX_FOOTPRINT',
    liquidityPool: 'TR_STELLAR_TX_LIQUIDITY_POOL',
    offer: 'TR_STELLAR_TX_OFFER',
    sequenceBumped: 'TR_STELLAR_TX_SEQUENCE_BUMPED',
    setOptions: 'TR_STELLAR_TX_SET_OPTIONS',
    sponsorship: 'TR_STELLAR_TX_SPONSORSHIP',
    trustlineFlags: 'TR_STELLAR_TX_TRUSTLINE_FLAGS',
    trustlineUpdated: 'TR_STELLAR_TX_TRUSTLINE_UPDATED',
};

// Tron contract types that move no value and are not staking, so they are classified as a
// contract call, but have a translated name of their own.
const TRON_CONTRACT_CALL_LABELS: Partial<Record<string, TranslationKey>> = {
    AccountCreateContract: 'TR_TRON_TX_CREATE_ACCOUNT',
    AccountUpdateContract: 'TR_TRON_TX_UPDATE_ACCOUNT',
    DelegateResourceContract: 'TR_TRON_TX_DELEGATE_RESOURCE',
    UnDelegateResourceContract: 'TR_TRON_TX_UNDELEGATE_RESOURCE',
};

export type TransactionLabel =
    | { id: TranslationKey }
    | { id: 'TR_TRON_TX_VOTED_VOTES'; votes: string }
    | { id: 'TR_STELLAR_TRUSTLINE_ADDED' | 'TR_STELLAR_TRUSTLINE_REMOVED'; assetCode: string };

export type GetTransactionLabelParams = {
    display: Pick<
        TransactionDisplay,
        'kind' | 'stellarOperationLabel' | 'tronContractType' | 'tronVotes'
    >;
    transaction: Pick<WalletAccountTransaction, 'stellarSpecific'>;
    isPending: boolean;
};

const getStellarOperationLabel = ({
    display,
    transaction,
}: Pick<GetTransactionLabelParams, 'display' | 'transaction'>): TransactionLabel | undefined => {
    if (display.stellarOperationLabel) {
        return { id: STELLAR_OPERATION_LABELS[display.stellarOperationLabel] };
    }

    const changeTrust = transaction.stellarSpecific?.changeTrust;

    if (!changeTrust) {
        return undefined;
    }

    return {
        id: changeTrust.isRemoval ? 'TR_STELLAR_TRUSTLINE_REMOVED' : 'TR_STELLAR_TRUSTLINE_ADDED',
        assetCode: changeTrust.assetCode,
    };
};

/**
 * The label of a transaction in a list row and in its detail: a short verb, in the past tense
 * once confirmed and in the -ing form while pending. Stellar ledger operations, Tron votes and the
 * named Tron contract types keep the translated names they already had.
 */
export const getTransactionLabel = ({
    display,
    transaction,
    isPending,
}: GetTransactionLabelParams): TransactionLabel => {
    const { kind, tronContractType, tronVotes } = display;

    if (kind === 'stellarOperation') {
        const stellarLabel = getStellarOperationLabel({ display, transaction });

        if (stellarLabel) {
            return stellarLabel;
        }
    }

    if (kind === 'vote' && tronVotes !== undefined) {
        return { id: 'TR_TRON_TX_VOTED_VOTES', votes: tronVotes };
    }

    const tronContractCallLabel =
        kind === 'contractCall' && tronContractType !== undefined
            ? TRON_CONTRACT_CALL_LABELS[tronContractType]
            : undefined;

    if (tronContractCallLabel) {
        return { id: tronContractCallLabel };
    }

    return { id: isPending ? KIND_LABELS[kind].pending : KIND_LABELS[kind].confirmed };
};
