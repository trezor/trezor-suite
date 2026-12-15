import { type NetworkSymbol } from '@trezor/network-module-types';
import { type StellarOperationLabel } from '@trezor/network-stellar/constants';

export const TRANSACTION_DISPLAY_KINDS = [
    'received',
    'sent',
    'sentToSelf',
    'cancelled',
    'swap',
    'wrap',
    'unwrap',
    'stake',
    'unstake',
    'claim',
    'vote',
    'approve',
    'revoke',
    'contractCall',
    'contractDeployment',
    'coinjoin',
    'stellarOperation',
    'unknown',
    'failed',
] as const;

export type TransactionDisplayKind = (typeof TRANSACTION_DISPLAY_KINDS)[number];

export type TransactionDisplayIcon =
    | 'arrowDown'
    | 'arrowUp'
    | 'arrowURightDown'
    | 'arrowsDownUp'
    | 'piggyBank'
    | 'fileCode'
    | 'shuffle'
    | 'questionSimple'
    | 'x'
    | 'ghost';

export type TransactionDisplayIntent = 'neutral' | 'critical';

/** The coin or token an amount is in; `contractAddress` is set for a token. */
export type TransactionDisplayAsset = {
    networkSymbol: NetworkSymbol;
    contractAddress?: string;
    symbol?: string;
};

/**
 * `neutral` is an amount worth showing although nothing arrived or left the spendable balance,
 * so it gets no sign and no colour.
 */
export type TransactionDisplayAmountSign = 'positive' | 'negative' | 'neutral';

export type TransactionDisplayAmountLine = {
    asset: TransactionDisplayAsset;
    /** In the asset's main units. Undefined for an unlimited allowance. */
    amount?: string;
    sign: TransactionDisplayAmountSign;
    isUnlimited?: boolean;
    /** The amount a failed transaction was meant to move. */
    isStruckThrough?: boolean;
    /**
     * The amount is not one of the transaction's own transfers: it was read from the calldata or
     * the staking data. A surface that lists the transfers has to add it as a line of its own.
     */
    isDerived?: boolean;
};

/** How the amounts of a transaction's own transfers are shown in a list row. */
export type TransactionDisplayAmountTreatment = 'signed' | 'neutral' | 'struckThrough' | 'hidden';

export type TransactionDisplay = {
    kind: TransactionDisplayKind;
    icon: TransactionDisplayIcon;
    intent: TransactionDisplayIntent;
    isPending: boolean;
    isSuspicious: boolean;
    /** The asset of the first amount line, or the one the action concerns. None when suspicious. */
    badgeAsset?: TransactionDisplayAsset;
    /** What was received comes first. */
    amountLines: TransactionDisplayAmountLine[];
    amountTreatment: TransactionDisplayAmountTreatment;
    /** Name of the known contract the transaction talked to, e.g. Lido. */
    protocol?: string;
    /** The contract method as the backend parsed it, for the detail only. */
    method?: string;
    instantStakeType?: 'stake' | 'unstake';
    stellarOperationLabel?: StellarOperationLabel;
    tronContractType?: string;
    tronVotes?: string;
};
