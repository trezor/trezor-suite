import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { getNetworkByYieldXyzId } from '@suite-common/wallet-config';
import { type AccountKey, type EvmSelectedFee } from '@suite-common/wallet-types';
import {
    asAmountUnit,
    getContractAddressForNetworkSymbol,
    unitsToSubunits,
} from '@suite-common/wallet-utils';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import {
    Calldata,
    type EvmAddress,
    fromGwei,
    fromIntegerString,
    isWrappedNativeToken,
} from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { YIELD_FLOW_AVAILABLE_STEPS } from '../yieldConstants';
import type {
    WrapReserveStatus,
    YieldFlowDisplayToken,
    YieldFlowResolvedData,
    YieldFlowStepId,
    YieldFlowType,
    YieldPendingTransactionState,
    YieldWithdrawOperation,
} from '../yieldTypes';

type TokenLike = {
    address?: string | null;
    symbol: string;
    decimals: number;
};

type NormalizedTokenAddressParams = {
    networkSymbol: NetworkSymbol;
    tokenAddress?: string | null;
};

type TokenMatchParams = {
    networkSymbol: NetworkSymbol;
    firstToken?: TokenLike;
    secondToken?: TokenLike;
};

type WithdrawRequestAmountParams = {
    networkSymbol: NetworkSymbol;
    amount: string;
    token: TokenLike;
    receiptToken: TokenLike;
    pricePerShare?: string | number;
};

type ConvertOutputTokenBalanceParams = {
    networkSymbol: NetworkSymbol;
    token: TokenLike;
    outputToken?: TokenLike;
    outputTokenBalance?: string | null;
    pricePerShareState?: {
        shareToken: TokenLike;
        quoteToken: TokenLike;
        price: string | number;
    };
};

type GetYieldFlowKeyParams = {
    accountKey: AccountKey;
    tokenContract?: string | null;
    yieldId: string;
};

type EvmFeeLevel = {
    baseFeePerGas?: string;
    feePerUnit: string;
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
};

type BuildYieldWithdrawCalldataParams = {
    amount: string;
    flowData: YieldFlowResolvedData;
    ownerAddress: EvmAddress;
    receiverAddress: EvmAddress;
    operation: YieldWithdrawOperation;
};

type BuildYieldDepositCalldataParams = {
    amount: string;
    flowData: YieldFlowResolvedData;
    ownerAddress: EvmAddress;
    receiverAddress: EvmAddress;
};

type BuildYieldUnsignedTransactionParams = {
    chainId: number;
    data: string;
    feeLevel: EvmFeeLevel;
    from: string;
    gasLimit: string;
    nonce: number;
    to: string;
    /** Native value carried by the transaction (hex). Non-zero for wraps; defaults to `0x0`. */
    value?: string;
};

type BuildEvmFeeFieldsParams = {
    feeLevel: EvmFeeLevel;
    gasLimit: string;
};

export const getYieldFlowKey = ({ accountKey, tokenContract, yieldId }: GetYieldFlowKeyParams) =>
    `${accountKey}:${yieldId}:${tokenContract?.toLowerCase() ?? ''}`;

export const isYieldActionForFlow = (
    type: YieldPendingTransactionState['type'],
    flowType: YieldFlowType,
) => type === flowType || (flowType === 'withdraw' && type === 'redeem');

type GetYieldFlowStepSequenceParams<TFlowType extends YieldFlowType> = {
    flowType: TFlowType;
    isWrappedNativeVault?: boolean;
};

type YieldFlowStepOf<TFlowType extends YieldFlowType> =
    (typeof YIELD_FLOW_AVAILABLE_STEPS)[TFlowType][number];

type YieldFlowStepSequence<TFlowType extends YieldFlowType> = readonly [
    YieldFlowStepOf<TFlowType>,
    ...YieldFlowStepOf<TFlowType>[],
];

export const getYieldFlowStepSequence = <TFlowType extends YieldFlowType>({
    flowType,
    isWrappedNativeVault = false,
}: GetYieldFlowStepSequenceParams<TFlowType>): YieldFlowStepSequence<TFlowType> => {
    const availableSteps: readonly YieldFlowStepOf<TFlowType>[] =
        YIELD_FLOW_AVAILABLE_STEPS[flowType];

    const sequence: readonly YieldFlowStepOf<TFlowType>[] = availableSteps.filter(step =>
        step === 'wrap' || step === 'unwrap' ? isWrappedNativeVault : true,
    );

    // Every flow keeps its unconditional 'action' and 'complete' steps, so the
    // filtered sequence is never empty.
    return sequence as YieldFlowStepSequence<TFlowType>;
};

/** Returns the next step in the sequence selected for the current vault. */
export const getNextYieldFlowStep = (
    flowType: YieldFlowType,
    step: YieldFlowStepId,
    isWrappedNativeVault = false,
): YieldFlowStepId => {
    const sequence = getYieldFlowStepSequence({ flowType, isWrappedNativeVault });
    const stepIndex = sequence.indexOf(step);

    if (stepIndex === -1) {
        return step;
    }

    return sequence[stepIndex + 1] ?? step;
};
type GetYieldWithdrawInputTokenParams = {
    flowData: YieldFlowResolvedData;
    operation: YieldWithdrawOperation;
};

export const getYieldWithdrawInputToken = ({
    flowData,
    operation,
}: GetYieldWithdrawInputTokenParams): YieldFlowDisplayToken =>
    operation === 'redeem' ? flowData.receiptToken : flowData.token;

export const buildYieldWithdrawCalldata = ({
    amount,
    flowData,
    ownerAddress,
    receiverAddress,
    operation,
}: BuildYieldWithdrawCalldataParams) => {
    const isRedeem = operation === 'redeem';
    const inputToken = getYieldWithdrawInputToken({ flowData, operation });
    const amountSubunits = unitsToSubunits({
        value: asAmountUnit(new BigNumber(amount)),
        decimals: inputToken.decimals,
    });

    const builderResult = isRedeem
        ? Calldata.evm.erc4626.redeem.encode(
              {
                  shares: amountSubunits,
                  receiver: receiverAddress,
                  owner: ownerAddress,
              },
              { sender: ownerAddress },
          )
        : Calldata.evm.erc4626.withdraw.encode(
              {
                  assets: amountSubunits,
                  receiver: receiverAddress,
                  owner: ownerAddress,
              },
              { sender: ownerAddress },
          );

    if (!builderResult.isValid || !builderResult.data) {
        const issues = builderResult.errors.map(issue => issue.code).join(', ');

        throw new Error(`Failed to encode withdraw calldata${issues ? `: ${issues}` : '.'}`);
    }

    return builderResult.data;
};

export const buildYieldDepositCalldata = ({
    amount,
    flowData,
    ownerAddress,
    receiverAddress,
}: BuildYieldDepositCalldataParams) => {
    const amountSubunits = unitsToSubunits({
        value: asAmountUnit(new BigNumber(amount)),
        decimals: flowData.token.decimals,
    });

    const builderResult = Calldata.evm.erc4626.deposit.encode(
        {
            assets: amountSubunits,
            receiver: receiverAddress,
        },
        { sender: ownerAddress },
    );

    if (!builderResult.isValid || !builderResult.data) {
        const issues = builderResult.errors.map(issue => issue.code).join(', ');

        throw new Error(`Failed to encode deposit calldata${issues ? `: ${issues}` : '.'}`);
    }

    return builderResult.data;
};

export const buildEvmFeeFields = ({ feeLevel, gasLimit }: BuildEvmFeeFieldsParams) => {
    const commonFields = {
        gasLimit: fromIntegerString(gasLimit).toHex(),
    };

    if (feeLevel.maxFeePerGas && feeLevel.maxPriorityFeePerGas) {
        return {
            ...commonFields,
            maxFeePerGas: fromGwei(feeLevel.maxFeePerGas).toWei('hex'),
            maxPriorityFeePerGas: fromGwei(feeLevel.maxPriorityFeePerGas).toWei('hex'),
        };
    }

    return {
        ...commonFields,
        gasPrice: fromGwei(feeLevel.feePerUnit).toWei('hex'),
    };
};

export const buildEvmSelectedFee = ({
    feeLevel,
    gasLimit,
}: BuildEvmFeeFieldsParams): EvmSelectedFee => {
    const feeFields = buildEvmFeeFields({ feeLevel, gasLimit });

    if ('maxFeePerGas' in feeFields && 'maxPriorityFeePerGas' in feeFields) {
        return {
            type: 'eip1559',
            ...feeFields,
            baseFeePerGas: fromGwei(feeLevel.baseFeePerGas ?? '0').toWei('hex'),
        };
    }

    return {
        type: 'legacy',
        ...feeFields,
    };
};

export const buildYieldUnsignedTransaction = ({
    chainId,
    data,
    feeLevel,
    from,
    gasLimit,
    nonce,
    to,
    value = '0x0',
}: BuildYieldUnsignedTransactionParams) => {
    const feeFields = buildEvmFeeFields({ feeLevel, gasLimit });
    const commonFields = {
        from,
        to,
        data,
        value,
        nonce,
        chainId,
        gasLimit: feeFields.gasLimit,
    };

    if ('maxFeePerGas' in feeFields && 'maxPriorityFeePerGas' in feeFields) {
        return {
            ...commonFields,
            type: 2,
            maxFeePerGas: feeFields.maxFeePerGas,
            maxPriorityFeePerGas: feeFields.maxPriorityFeePerGas,
        };
    }

    return {
        ...commonFields,
        gasPrice: feeFields.gasPrice,
    };
};

type BuildYieldWrapTransactionDataParams = {
    wrapAmount: string;
    decimals: number;
};

// WETH `deposit()` carries the wrapped amount in the transaction value, not in calldata.
export const buildYieldWrapTransactionData = ({
    wrapAmount,
    decimals,
}: BuildYieldWrapTransactionDataParams) => {
    const builderResult = Calldata.evm.weth.deposit.encode({});

    if (!builderResult.isValid || !builderResult.data) {
        throw new Error('Failed to encode WETH deposit calldata.');
    }

    const valueSubunits = unitsToSubunits({
        value: asAmountUnit(new BigNumber(wrapAmount)),
        decimals,
    });

    return {
        data: builderResult.data,
        value: fromIntegerString(valueSubunits.toFixed(0)).toHex(),
    };
};

type BuildYieldUnwrapTransactionDataParams = {
    unwrapAmount: string;
    decimals: number;
};

export const buildYieldUnwrapTransactionData = ({
    unwrapAmount,
    decimals,
}: BuildYieldUnwrapTransactionDataParams) => {
    const wadSubunits = unitsToSubunits({
        value: asAmountUnit(new BigNumber(unwrapAmount)),
        decimals,
    });

    const builderResult = Calldata.evm.weth.withdraw.encode({ wad: wadSubunits });

    if (!builderResult.isValid || !builderResult.data) {
        const issues = builderResult.errors.map(issue => issue.code).join(', ');

        throw new Error(`Failed to encode WETH withdraw calldata${issues ? `: ${issues}` : '.'}`);
    }

    return { data: builderResult.data };
};

type GetYieldDepositableBalanceParams = {
    networkSymbol: NetworkSymbol;
    /** Native coin balance in display units, NOT subunits. */
    nativeFormattedBalance: string;
    vaultTokenAddress?: string | null;
    matchedTokenBalance?: string | null;
};

/**
 * Native balance that can be wrapped, after keeping `reserve` (the recommended fee reserve, in
 * display units) aside to cover the follow-up wrap + approve + deposit (+ exit) fees.
 */
export const getWrappableNativeBalance = (
    nativeFormattedBalance: string,
    reserve: string,
): string =>
    BigNumber.max(0, new BigNumber(nativeFormattedBalance || '0').minus(reserve)).toString();

type GetWrapReserveStatusParams = {
    amountInput: string;
    /** Native coin balance in display units, NOT subunits. */
    nativeFormattedBalance: string;
    /** Recommended fee reserve in display units. */
    reserve: string;
};

/**
 * How wrapping `amountInput` out of `nativeFormattedBalance` relates to `reserve`: `'kept'` when
 * exactly the reserve is left behind (the "Max" amount), `'below'` when the amount eats into it,
 * `'none'` when more than the reserve is left. The amount is assumed to be within the balance;
 * wrapping more than the whole balance is a hard "insufficient funds" error handled separately.
 */
export const getWrapReserveStatus = ({
    amountInput,
    nativeFormattedBalance,
    reserve,
}: GetWrapReserveStatusParams): WrapReserveStatus => {
    const amount = new BigNumber(amountInput || '0');
    const balance = new BigNumber(nativeFormattedBalance || '0');

    if (!amount.isFinite() || !balance.isFinite() || amount.lte(0) || amount.gt(balance)) {
        return 'none';
    }

    const remaining = balance.minus(amount);

    if (remaining.eq(reserve)) {
        return 'kept';
    }

    return remaining.lt(reserve) ? 'below' : 'none';
};

/**
 * Balance available for a yield deposit. For a wrapped-native (WETH) vault the native balance can
 * be wrapped, so the full native balance counts in on top of the already-held wrapped token. The
 * fee reserve is intentionally NOT deducted here — the summary shows the user's full depositable
 * amount (native + wrapped); the fee reserve is a concern of the deposit flow, not the headline
 * figure.
 */
export const getYieldDepositableBalance = ({
    networkSymbol,
    nativeFormattedBalance,
    vaultTokenAddress,
    matchedTokenBalance,
}: GetYieldDepositableBalanceParams): string => {
    // Normal deposit: only the already-held vault-token balance is spendable.
    const tokenDepositBalance = matchedTokenBalance ?? '0';

    if (!isWrappedNativeToken(networkSymbol, vaultTokenAddress)) {
        return tokenDepositBalance;
    }

    // Native-asset deposit: the full native balance can be wrapped and counts in.
    return new BigNumber(tokenDepositBalance).plus(nativeFormattedBalance || '0').toString();
};

type GetYieldDepositAvailableBalanceParams = {
    tokenBalance?: string | null;
    wrappedAmount?: string | null;
};

/**
 * Balance a yield deposit amount is validated against. Right after a wrap the account can still
 * report the pre-wrap wrapped-token balance — deposit() emits no ERC-20 transfer, so the backend
 * omits the token until it is tracked — which would block the very deposit the flow wrapped for.
 * The just-wrapped amount is a lower bound of what the account holds, and taking the larger of
 * the two cannot double-count: a refreshed balance already includes the wrap.
 */
export const getYieldDepositAvailableBalance = ({
    tokenBalance,
    wrappedAmount,
}: GetYieldDepositAvailableBalanceParams): string => {
    const balance = new BigNumber(tokenBalance || '0');
    const wrapped = new BigNumber(wrappedAmount || '0');

    return BigNumber.max(
        balance.isFinite() ? balance : 0,
        wrapped.isFinite() ? wrapped : 0,
    ).toString();
};

type YieldTxReviewFlowIdentity = {
    accountKey?: AccountKey;
    flowKey?: string;
    flowType?: YieldFlowType;
    withdrawOperation?: YieldWithdrawOperation;
    createdTimestamp?: number;
};

type YieldTxReviewFlowMatchParams = {
    accountKey: AccountKey;
    flowKey: string;
    flowType: YieldFlowType;
    withdrawOperation?: YieldWithdrawOperation;
    notBefore?: number;
};

export const isYieldTxReviewForFlow = (
    txReview: YieldTxReviewFlowIdentity,
    { accountKey, flowKey, flowType, withdrawOperation, notBefore }: YieldTxReviewFlowMatchParams,
) =>
    txReview.accountKey === accountKey &&
    txReview.flowKey === flowKey &&
    txReview.flowType === flowType &&
    txReview.withdrawOperation === withdrawOperation &&
    (notBefore === undefined || (txReview.createdTimestamp ?? 0) >= notBefore);

export const splitYieldPendingTransaction = (
    pendingTransaction: YieldPendingTransactionState | null,
    flowType: YieldFlowType,
) => {
    const isApprovalPending =
        pendingTransaction?.type === 'approve' || pendingTransaction?.type === 'revoke';

    return {
        approvalPendingTransaction: isApprovalPending ? pendingTransaction : undefined,
        actionPendingTransaction:
            pendingTransaction && isYieldActionForFlow(pendingTransaction.type, flowType)
                ? pendingTransaction
                : undefined,
    };
};

const getNormalizedTokenAddress = ({
    networkSymbol,
    tokenAddress,
}: NormalizedTokenAddressParams): string | undefined => {
    if (!tokenAddress) {
        return undefined;
    }

    return getContractAddressForNetworkSymbol(networkSymbol, tokenAddress);
};

export const doTokensMatch = ({
    networkSymbol,
    firstToken,
    secondToken,
}: TokenMatchParams): boolean => {
    if (!firstToken || !secondToken) {
        return false;
    }

    const firstTokenAddress = getNormalizedTokenAddress({
        networkSymbol,
        tokenAddress: firstToken.address,
    });
    const secondTokenAddress = getNormalizedTokenAddress({
        networkSymbol,
        tokenAddress: secondToken.address,
    });

    if (firstTokenAddress && secondTokenAddress) {
        return firstTokenAddress === secondTokenAddress;
    }

    return (
        firstToken.symbol.toLowerCase() === secondToken.symbol.toLowerCase() &&
        firstToken.decimals === secondToken.decimals
    );
};

export const getWithdrawRequestAmount = ({
    networkSymbol,
    amount,
    token,
    receiptToken,
    pricePerShare,
}: WithdrawRequestAmountParams): string | null => {
    if (doTokensMatch({ networkSymbol, firstToken: token, secondToken: receiptToken })) {
        return amount;
    }

    if (!pricePerShare || new BigNumber(pricePerShare).lte(0)) {
        return null;
    }

    // Divide in share subunits to avoid rounding up at the last decimal of a receipt token.
    return new BigNumber(amount)
        .shiftedBy(receiptToken.decimals)
        .dividedToIntegerBy(pricePerShare)
        .shiftedBy(-receiptToken.decimals)
        .toFixed();
};

export const canConvertOutputTokenBalanceToInputTokenAmount = ({
    networkSymbol,
    token,
    outputToken,
    pricePerShareState,
}: Omit<ConvertOutputTokenBalanceParams, 'outputTokenBalance'>): boolean => {
    if (doTokensMatch({ networkSymbol, firstToken: outputToken, secondToken: token })) {
        return true;
    }

    if (pricePerShareState === undefined) {
        return false;
    }

    const price = new BigNumber(pricePerShareState.price);

    return (
        price.isFinite() &&
        price.gt(0) &&
        doTokensMatch({
            networkSymbol,
            firstToken: pricePerShareState.shareToken,
            secondToken: outputToken,
        }) &&
        doTokensMatch({
            networkSymbol,
            firstToken: pricePerShareState.quoteToken,
            secondToken: token,
        })
    );
};

export const getConvertedOutputTokenBalanceToInputTokenAmount = ({
    networkSymbol,
    token,
    outputToken,
    outputTokenBalance,
    pricePerShareState,
}: ConvertOutputTokenBalanceParams) => {
    if (!outputTokenBalance) {
        return '0';
    }

    if (doTokensMatch({ networkSymbol, firstToken: outputToken, secondToken: token })) {
        return outputTokenBalance;
    }

    if (
        !pricePerShareState ||
        !canConvertOutputTokenBalanceToInputTokenAmount({
            networkSymbol,
            token,
            outputToken,
            pricePerShareState,
        })
    ) {
        return '0';
    }

    return new BigNumber(outputTokenBalance)
        .times(pricePerShareState.price)
        .decimalPlaces(token.decimals, BigNumber.ROUND_DOWN)
        .toString();
};

const getVaultAddressFromYieldId = (yieldId: string) =>
    yieldId.match(/0x[a-fA-F0-9]{40}/)?.[0] ?? null;

export const getYieldVaultContractAddress = (vault: Pick<YieldDtoV2, 'id' | 'outputToken'>) =>
    vault.outputToken?.address ?? getVaultAddressFromYieldId(vault.id);

export const isYieldDepositAvailable = (vault: Pick<YieldDtoV2, 'metadata' | 'status'>) =>
    vault.status.enter && !vault.metadata.underMaintenance && !vault.metadata.deprecated;

export type YieldWithdrawalLimit =
    | { type: 'unlimited' }
    | { type: 'unavailable' }
    | { type: 'partial'; amount: string; shares: string };

type WithdrawalVault = Pick<YieldDtoV2, 'network' | 'token' | 'outputToken' | 'state' | 'status'>;

// Liquidity is vault-wide and reported in underlying units. Missing data is not a pause.
// Without a position, the composer checks the requested amount against the vault cap alone.
export const getYieldWithdrawalLimit = (
    vault: WithdrawalVault,
    depositedSharesAmount?: string,
): YieldWithdrawalLimit => {
    if (!vault.status.exit) return { type: 'unavailable' };

    const liquidityState = vault.state?.liquidityState;
    if (liquidityState?.liquidity == null) return { type: 'unlimited' };

    const networkSymbol = getNetworkByYieldXyzId(vault.network)?.symbol;
    const { token, outputToken } = vault;
    const liquidity = new BigNumber(liquidityState.liquidity);
    if (
        !networkSymbol ||
        liquidityState.token.network !== vault.network ||
        !doTokensMatch({ networkSymbol, firstToken: token, secondToken: liquidityState.token }) ||
        !liquidity.isFinite() ||
        liquidity.lt(0)
    ) {
        return { type: 'unlimited' };
    }

    const available = liquidity.decimalPlaces(token.decimals, BigNumber.ROUND_DOWN);
    if (available.isZero()) return { type: 'unavailable' };

    const pricePerShareState = vault.state?.pricePerShareState;
    if (
        !outputToken ||
        !canConvertOutputTokenBalanceToInputTokenAmount({
            networkSymbol,
            token,
            outputToken,
            pricePerShareState,
        })
    ) {
        return { type: 'unlimited' };
    }

    const amount = available.toFixed();
    const shares = getWithdrawRequestAmount({
        networkSymbol,
        token,
        receiptToken: outputToken,
        amount,
        pricePerShare: pricePerShareState?.price,
    });
    if (
        shares === null ||
        (depositedSharesAmount !== undefined && new BigNumber(depositedSharesAmount).lte(shares))
    ) {
        return { type: 'unlimited' };
    }

    return { type: 'partial', amount, shares };
};

type YieldVaultMatchFields = Pick<
    YieldDtoV2,
    'metadata' | 'network' | 'status' | 'token' | 'outputToken'
>;

type GetYieldVaultsForTokenParams<TVault extends YieldVaultMatchFields> = {
    vaults: TVault[] | undefined;
    networkSymbol: NetworkSymbol;
    token: TokenLike;
};

const isYieldVaultOnNetwork = (vault: YieldVaultMatchFields, networkSymbol: NetworkSymbol) =>
    getNetworkByYieldXyzId(vault.network)?.symbol === networkSymbol;

// Input-token matching invites a deposit, so it also requires deposits to be open.
export const getYieldVaultsForInputToken = <TVault extends YieldVaultMatchFields>({
    vaults,
    networkSymbol,
    token,
}: GetYieldVaultsForTokenParams<TVault>): TVault[] =>
    (vaults ?? []).filter(
        vault =>
            isYieldDepositAvailable(vault) &&
            isYieldVaultOnNetwork(vault, networkSymbol) &&
            doTokensMatch({ networkSymbol, firstToken: token, secondToken: vault.token }),
    );

export const getYieldVaultForOutputToken = <TVault extends YieldVaultMatchFields>({
    vaults,
    networkSymbol,
    token,
}: GetYieldVaultsForTokenParams<TVault>): TVault | undefined =>
    vaults?.find(
        vault =>
            isYieldVaultOnNetwork(vault, networkSymbol) &&
            doTokensMatch({ networkSymbol, firstToken: token, secondToken: vault.outputToken }),
    );

type GetYieldVaultByOutputTokenAddressParams<TVault extends YieldVaultMatchFields> = {
    vaults: TVault[] | undefined;
    networkSymbol: NetworkSymbol;
    outputTokenAddress: string;
};

export const getYieldVaultByOutputTokenAddress = <TVault extends YieldVaultMatchFields>({
    vaults,
    networkSymbol,
    outputTokenAddress,
}: GetYieldVaultByOutputTokenAddressParams<TVault>): TVault | undefined => {
    const normalizedAddress = getContractAddressForNetworkSymbol(networkSymbol, outputTokenAddress);

    return vaults?.find(
        vault =>
            isYieldVaultOnNetwork(vault, networkSymbol) &&
            getNormalizedTokenAddress({
                networkSymbol,
                tokenAddress: vault.outputToken?.address,
            }) === normalizedAddress,
    );
};

type YieldVaultPositionParams = {
    networkSymbol: NetworkSymbol;
    vault: Pick<YieldDtoV2, 'outputToken'>;
    accountTokens: Pick<TokenInfo, 'contract' | 'symbol' | 'decimals' | 'balance'>[] | undefined;
};

/** Whether the account already holds the vault's receipt token, i.e. has deposited into it. */
export const hasYieldVaultPosition = ({
    networkSymbol,
    vault,
    accountTokens,
}: YieldVaultPositionParams): boolean =>
    (accountTokens ?? []).some(
        accountToken =>
            accountToken.symbol !== undefined &&
            doTokensMatch({
                networkSymbol,
                firstToken: {
                    address: accountToken.contract,
                    symbol: accountToken.symbol,
                    decimals: accountToken.decimals,
                },
                secondToken: vault.outputToken,
            }) &&
            new BigNumber(accountToken.balance ?? '0').gt(0),
    );

export const getYieldVaultAddress = (flowData: YieldFlowResolvedData) =>
    flowData.receiptToken.contractAddress ?? getYieldVaultContractAddress(flowData.vault);
