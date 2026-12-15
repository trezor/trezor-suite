import {
    convertAmountSubunitsToUnits,
    formatCardanoDeposit,
    formatCardanoWithdrawal,
    formatNetworkAmount,
    getCardanoStakingSignValue,
} from '@suite-common/wallet-utils';
import { type TokenInfo, type TokenTransfer } from '@trezor/blockchain-link-types';
import {
    Calldata,
    getUnstakeAmountByEthereumDataHex,
    getUnwrapAmountByEthereumDataHex,
    getWrappedNativeTxTarget,
} from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { getEvmContractAddress } from './getTransactionDisplayKind';
import {
    type TransactionDisplayAmountLine,
    type TransactionDisplayAmountSign,
    type TransactionDisplayAsset,
    type TransactionDisplayKind,
} from './transactionDisplayTypes';

// An allowance this large is the "unlimited" approval wallets and dapps ask for (2^256 - 1, or
// 2^255 and above for the few tokens that cap it).
const UNLIMITED_ALLOWANCE_THRESHOLD = 2n ** 255n;

const SIGN_ORDER: Record<TransactionDisplayAmountSign, number> = {
    positive: 0,
    negative: 1,
    neutral: 2,
};

const isZero = (amount: string | undefined) => new BigNumber(amount ?? '0').isZero();

const getNativeAsset = (transaction: WalletAccountTransaction): TransactionDisplayAsset => ({
    networkSymbol: transaction.symbol,
});

type GetNativeLineParams = {
    transaction: WalletAccountTransaction;
    amountSubunits: string;
    sign: TransactionDisplayAmountSign;
};

const getNativeLine = ({
    transaction,
    amountSubunits,
    sign,
}: GetNativeLineParams): TransactionDisplayAmountLine => ({
    asset: getNativeAsset(transaction),
    amount: formatNetworkAmount(new BigNumber(amountSubunits).abs().toFixed(), transaction.symbol),
    sign,
});

const getTransferSign = (type: string): TransactionDisplayAmountSign | undefined => {
    if (type === 'recv') return 'positive';
    if (type === 'sent') return 'negative';

    return undefined;
};

const getTokenLine = (
    transaction: WalletAccountTransaction,
    transfer: TokenTransfer,
): TransactionDisplayAmountLine => ({
    asset: {
        networkSymbol: transaction.symbol,
        contractAddress: transfer.contract,
        symbol: transfer.symbol,
    },
    amount: convertAmountSubunitsToUnits(transfer.amount, transfer.decimals),
    sign: getTransferSign(transfer.type) ?? 'neutral',
});

const sortReceivedFirst = (lines: TransactionDisplayAmountLine[]) =>
    lines.toSorted((a, b) => SIGN_ORDER[a.sign] - SIGN_ORDER[b.sign]);

/** Every asset that moved in or out of the account, what was received first. */
const getMovementLines = (transaction: WalletAccountTransaction) => {
    const { type, amount, tokens, internalTransfers } = transaction;
    const lines = tokens.map(transfer => getTokenLine(transaction, transfer));

    internalTransfers.forEach(transfer => {
        const sign = getTransferSign(transfer.type);

        if (sign && !isZero(transfer.amount)) {
            lines.push(getNativeLine({ transaction, amountSubunits: transfer.amount, sign }));
        }
    });

    // The amount of a transaction sent to self is its fee.
    if (type !== 'self' && !isZero(amount)) {
        const sign =
            type === 'joint'
                ? getTransferSign(new BigNumber(amount).isNegative() ? 'sent' : 'recv')
                : getTransferSign(type);

        lines.push(getNativeLine({ transaction, amountSubunits: amount, sign: sign ?? 'neutral' }));
    }

    return sortReceivedFirst(lines);
};

type GetWrapLinesParams = {
    transaction: WalletAccountTransaction;
    kind: Extract<TransactionDisplayKind, 'wrap' | 'unwrap'>;
};

/**
 * Both legs of a wrap or an unwrap. Wrapping is 1:1 and most wrapped-native contracts emit no
 * Transfer event for it, so the backend often reports one leg only. The other one is read from
 * the transaction itself: its value for a wrap, the withdraw(uint256) calldata for an unwrap.
 */
const getWrapLines = ({ transaction, kind }: GetWrapLinesParams) => {
    const movementLines = getMovementLines(transaction);
    const wrappedContractAddress = getWrappedNativeTxTarget(transaction);
    const amountSubunits =
        kind === 'wrap'
            ? transaction.amount
            : (getUnwrapAmountByEthereumDataHex(transaction.ethereumSpecific?.data) ?? undefined);

    if (
        wrappedContractAddress === undefined ||
        amountSubunits === undefined ||
        isZero(amountSubunits)
    ) {
        return movementLines;
    }

    const derivedLines: TransactionDisplayAmountLine[] = [];
    const hasWrappedLeg = movementLines.some(
        ({ asset }) =>
            asset.contractAddress?.toLowerCase() === wrappedContractAddress.toLowerCase(),
    );
    const hasNativeLeg = movementLines.some(({ asset }) => asset.contractAddress === undefined);

    if (!hasWrappedLeg) {
        derivedLines.push({
            asset: { networkSymbol: transaction.symbol, contractAddress: wrappedContractAddress },
            // The wrapped token has the decimals of the coin it wraps.
            amount: formatNetworkAmount(amountSubunits, transaction.symbol),
            sign: kind === 'wrap' ? 'positive' : 'negative',
            isDerived: true,
        });
    }

    if (!hasNativeLeg) {
        derivedLines.push({
            ...getNativeLine({
                transaction,
                amountSubunits,
                sign: kind === 'wrap' ? 'negative' : 'positive',
            }),
            isDerived: true,
        });
    }

    return sortReceivedFirst([...movementLines, ...derivedLines]);
};

const getSentToSelfLines = (transaction: WalletAccountTransaction) => {
    if (transaction.tokens.length > 0) {
        return transaction.tokens.map(transfer => ({
            ...getTokenLine(transaction, transfer),
            sign: 'neutral' as const,
        }));
    }

    const total = transaction.targets.reduce(
        (sum, target) => sum.plus(target.amount ?? '0'),
        new BigNumber(0),
    );

    return total.isZero()
        ? []
        : [getNativeLine({ transaction, amountSubunits: total.toFixed(), sign: 'neutral' })];
};

const getCardanoDepositLines = (
    transaction: WalletAccountTransaction,
): TransactionDisplayAmountLine[] => {
    const deposit = formatCardanoDeposit(transaction);

    return deposit === undefined
        ? []
        : [
              {
                  asset: getNativeAsset(transaction),
                  amount: deposit,
                  sign: getCardanoStakingSignValue(transaction),
              },
          ];
};

const getStakeLines = (transaction: WalletAccountTransaction) => {
    if (transaction.cardanoSpecific) {
        // Delegating does not lock ADA and the delegated amount is not part of the transaction,
        // so only the deposit a registration pays is shown.
        return getCardanoDepositLines(transaction);
    }

    const solanaAmount = transaction.solanaSpecific?.stakeOperation?.amount;

    if (solanaAmount !== undefined && !isZero(solanaAmount)) {
        return [getNativeLine({ transaction, amountSubunits: solanaAmount, sign: 'negative' })];
    }

    return getMovementLines(transaction);
};

const getUnstakeAmountSubunits = ({
    tronSpecific,
    solanaSpecific,
    ethereumSpecific,
}: WalletAccountTransaction) =>
    tronSpecific?.unstakeAmount ??
    solanaSpecific?.stakeOperation?.amount ??
    getUnstakeAmountByEthereumDataHex(ethereumSpecific?.data) ??
    undefined;

const getUnstakeLines = (transaction: WalletAccountTransaction) => {
    if (transaction.cardanoSpecific) {
        return getCardanoDepositLines(transaction);
    }

    const amountSubunits = getUnstakeAmountSubunits(transaction);

    // Nothing arrives until the claim, so the unstaked amount carries no sign.
    return amountSubunits === undefined || isZero(amountSubunits)
        ? []
        : [{ ...getNativeLine({ transaction, amountSubunits, sign: 'neutral' }), isDerived: true }];
};

const getClaimLines = (transaction: WalletAccountTransaction) => {
    const cardanoWithdrawal = formatCardanoWithdrawal(transaction);

    if (cardanoWithdrawal !== undefined) {
        return [
            {
                asset: getNativeAsset(transaction),
                amount: cardanoWithdrawal,
                sign: 'positive' as const,
            },
        ];
    }

    const movementLines = getMovementLines(transaction);
    const solanaAmount = transaction.solanaSpecific?.stakeOperation?.amount;

    return movementLines.length === 0 && solanaAmount !== undefined && !isZero(solanaAmount)
        ? [getNativeLine({ transaction, amountSubunits: solanaAmount, sign: 'positive' })]
        : movementLines;
};

type GetAllowanceLinesParams = {
    transaction: WalletAccountTransaction;
    accountTokens: readonly TokenInfo[];
};

const getAllowanceLines = ({
    transaction,
    accountTokens,
}: GetAllowanceLinesParams): TransactionDisplayAmountLine[] => {
    const contractAddress = getEvmContractAddress(transaction);
    const approval = Calldata.evm.erc20.approve.decode(transaction.ethereumSpecific?.data);

    if (contractAddress === undefined || approval === null) {
        return [];
    }

    const token = accountTokens.find(
        ({ contract }) => contract.toLowerCase() === contractAddress.toLowerCase(),
    );
    const asset: TransactionDisplayAsset = {
        networkSymbol: transaction.symbol,
        contractAddress,
        symbol: token?.symbol,
    };

    if (approval.amount >= UNLIMITED_ALLOWANCE_THRESHOLD) {
        return [{ asset, sign: 'neutral', isUnlimited: true, isDerived: true }];
    }

    if (approval.amount === 0n) {
        return [{ asset, amount: '0', sign: 'neutral', isDerived: true }];
    }

    // Without the token's decimals the raw number would mislead, so only the asset is named.
    return token === undefined
        ? []
        : [
              {
                  asset,
                  amount: convertAmountSubunitsToUnits(approval.amount.toString(), token.decimals),
                  sign: 'neutral',
                  isDerived: true,
              },
          ];
};

const getFailedLines = (transaction: WalletAccountTransaction) =>
    getMovementLines(transaction).map(line => ({
        ...line,
        sign: 'neutral' as const,
        isStruckThrough: true,
    }));

type GetTransactionDisplayAmountLinesParams = {
    transaction: WalletAccountTransaction;
    kind: TransactionDisplayKind;
    accountTokens: readonly TokenInfo[];
};

/**
 * The amounts a row shows for a transaction. The sign follows the spendable balance: positive when
 * value arrives, negative when it leaves, and neutral when an amount is worth showing but nothing
 * arrived or left.
 */
export const getTransactionDisplayAmountLines = ({
    transaction,
    kind,
    accountTokens,
}: GetTransactionDisplayAmountLinesParams): TransactionDisplayAmountLine[] => {
    switch (kind) {
        case 'received':
        case 'sent':
        case 'swap':
        case 'coinjoin':
            return getMovementLines(transaction);
        case 'wrap':
        case 'unwrap':
            return getWrapLines({ transaction, kind });
        case 'sentToSelf':
            return getSentToSelfLines(transaction);
        case 'stake':
            return getStakeLines(transaction);
        case 'unstake':
            return getUnstakeLines(transaction);
        case 'claim':
            return getClaimLines(transaction);
        case 'approve':
        case 'revoke':
            return getAllowanceLines({ transaction, accountTokens });
        case 'failed':
            return getFailedLines(transaction);
        case 'cancelled':
        case 'vote':
        case 'contractCall':
        case 'contractDeployment':
        case 'stellarOperation':
        case 'unknown':
            return [];
        default:
            return exhaustive(kind);
    }
};
