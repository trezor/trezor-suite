import { type DexApprovalType, type ExchangeTrade } from 'invity-api';

import { getAllowanceTransactionStatus } from '@suite-common/wallet-core';
import {
    type AllowanceLimitType,
    type AllowanceStepState,
    type AllowanceStepVariant,
} from '@suite-common/wallet-types';
import {
    APPROVAL_TYPE_BY_LIMIT_TYPE,
    isPending,
    tokenSupportsIncreasingAllowance,
} from '@suite-common/wallet-utils';
import { getErc20ApproveSpender, isEvmApprovalTx } from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { hasExistingAllowance } from './exchangeAllowanceUtils';
import { parseCryptoId } from '../../utils';

export type ApprovalFlowStepType = AllowanceStepVariant | 'swap';

export type ApprovalFlowSentTxids = Partial<Record<AllowanceStepVariant, string>>;

export type ApprovalFlowState = {
    steps: ApprovalFlowStepType[];
    sentTxids: ApprovalFlowSentTxids;
};

export type ApprovalFlowStepStatus = AllowanceStepState | 'upcoming';

export type ApprovalFlowStep = {
    type: ApprovalFlowStepType;
    status: ApprovalFlowStepStatus;
};

export const getExchangeApprovalType = (
    variant: AllowanceStepVariant,
    limitType: AllowanceLimitType,
): DexApprovalType => (variant === 'revoke' ? 'ZERO' : APPROVAL_TYPE_BY_LIMIT_TYPE[limitType]);

export const getApprovalFlowSteps = (
    quote: ExchangeTrade,
    currentAllowance?: string,
): ApprovalFlowStepType[] => {
    if (!hasExistingAllowance(quote, currentAllowance)) {
        return ['approve', 'swap'];
    }

    const contractAddress = quote.send ? parseCryptoId(quote.send).contractAddress : undefined;

    return tokenSupportsIncreasingAllowance(contractAddress)
        ? ['increase', 'swap']
        : ['revoke', 'approve', 'swap'];
};

const isSameAddress = (address: string, otherAddress: string | undefined) =>
    address.toLowerCase() === otherAddress?.toLowerCase();

export const findPendingApprovalTxid = (
    transactions: WalletAccountTransaction[],
    quote: ExchangeTrade | undefined,
): string | undefined => {
    const contractAddress = quote?.send ? parseCryptoId(quote.send).contractAddress : undefined;
    const spender = getErc20ApproveSpender(quote?.dexTx?.data);

    if (!contractAddress || !spender) {
        return undefined;
    }

    return transactions.find(
        tx =>
            isPending(tx) &&
            isSameAddress(spender, getErc20ApproveSpender(tx.ethereumSpecific?.data)) &&
            tx.details.vout.some(output =>
                output.addresses?.some(address => isSameAddress(contractAddress, address)),
            ),
    )?.txid;
};

type SentTxOutcome = 'pending' | 'failed' | 'done';

const getSentTxOutcome = (tx: WalletAccountTransaction | undefined): SentTxOutcome => {
    const { isFailed, isConfirmed } = getAllowanceTransactionStatus(tx);

    if (!isFailed && !isConfirmed) {
        return 'pending';
    }

    return isConfirmed && isEvmApprovalTx(tx?.ethereumSpecific?.data) ? 'done' : 'failed';
};

export const isApprovalConfirmed = (quote: ExchangeTrade) =>
    quote.status === 'CONFIRM' || quote.status === 'SIGN_DATA';

type IsStepDoneParams = {
    type: ApprovalFlowStepType;
    quote: ExchangeTrade;
    outcome: SentTxOutcome | undefined;
    currentAllowance: string | undefined;
};

const isStepDone = ({ type, quote, outcome, currentAllowance }: IsStepDoneParams) => {
    if (type === 'swap') {
        return false;
    }

    if (isApprovalConfirmed(quote)) {
        return true;
    }

    if (outcome) {
        return outcome === 'done';
    }

    return type === 'revoke' && !hasExistingAllowance(quote, currentAllowance);
};

const isStepPending = (
    type: ApprovalFlowStepType,
    quote: ExchangeTrade,
    hasPendingApprovalTx: boolean,
) =>
    hasPendingApprovalTx ||
    (quote.status === 'APPROVAL_PENDING' &&
        (type === 'revoke') === (quote.approvalType === 'ZERO'));

type GetApprovalFlowStepStatusesParams = {
    steps: ApprovalFlowStepType[];
    quote: ExchangeTrade | undefined;
    sentTxids: ApprovalFlowSentTxids;
    transactions: WalletAccountTransaction[];
    hasPendingApprovalTx: boolean;
    currentAllowance?: string;
};

export const getApprovalFlowStepStatuses = ({
    steps,
    quote,
    sentTxids,
    transactions,
    hasPendingApprovalTx,
    currentAllowance,
}: GetApprovalFlowStepStatusesParams): ApprovalFlowStep[] => {
    if (!quote) {
        return [];
    }

    const outcomes = steps.map((type): SentTxOutcome | undefined => {
        const txid = type === 'swap' ? undefined : sentTxids[type];

        return txid
            ? getSentTxOutcome(transactions.find(transaction => transaction.txid === txid))
            : undefined;
    });

    const currentIndex = steps.findIndex(
        (type, index) => !isStepDone({ type, quote, outcome: outcomes[index], currentAllowance }),
    );

    return steps.map((type, index): ApprovalFlowStep => {
        if (currentIndex === -1 || index < currentIndex) {
            return { type, status: 'done' };
        }

        if (index > currentIndex || type === 'swap') {
            return { type, status: 'upcoming' };
        }

        const outcome = outcomes[index];

        if (outcome === 'pending') {
            return { type, status: 'pending' };
        }

        const isPendingByProvider = !outcome && isStepPending(type, quote, hasPendingApprovalTx);

        return { type, status: isPendingByProvider ? 'pending' : 'active' };
    });
};
