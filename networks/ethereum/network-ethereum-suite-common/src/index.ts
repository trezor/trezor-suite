export {
    type EthereumSuiteCommonNetworkModule,
    type EthereumSuiteCommonNetworkModuleDeps,
    createEthereumSuiteCommonNetworkModule,
} from './createEthereumSuiteCommonNetworkModule';

// These exports are temporary migration aids. Once network modularization is complete,
// wrapped-native token configuration shall remain private to the Ethereum network module.
export {
    getWrappedNativeAddress,
    getWrappedNativeSymbol,
    getWrappedNativeToken,
    isNativeTokenWrappable,
    isWrappedNativeToken,
} from './wrappedNativeToken';

export { networkConfigBySymbol } from './networkConfig';
export {
    type EvmFeeLevelRates,
    type EvmGasPrices,
    type ToEvmSignTransactionParams,
    getEvmGasPrices,
    toEvmSignTransaction,
} from './evmSignTransaction';
export { getEvmTransactionHash } from './evmTransactionHash';

export { Calldata } from './calldata/calldata';
export { Verifier } from './calldata/verifier';
export { EVM_ABI } from './calldata/constants/evm';
export { type EvmAddress, asEvmAddress } from './calldata/types/evm';
export type { VerifyIssue } from './calldata/types/verifier';
export {
    isEvmClearSigningTx,
    getEvmClearSignedSwapCoverage,
    type ClearSigningCoverage,
} from './calldata/clearSigning';
export {
    decodeClearSignedSwap,
    NATIVE_CURRENCY,
    type DecodedClearSignedSwap,
    type ClearSignedSwapLeg,
} from './calldata/clearSigningSwap';

export { LidoContractReads, type LidoWithdrawalRequestStatus } from './lido/lidoContractReads';
export {
    getLidoDeployment,
    LIDO_MAX_CLAIM_REQUESTS_PER_TRANSACTION,
    LIDO_MAX_STETH_WITHDRAWAL_AMOUNT,
    LIDO_MIN_STETH_WITHDRAWAL_AMOUNT,
    LIDO_REFERRAL_ADDRESS,
    LIDO_WITHDRAWAL_NFT,
    LIDO_WITHDRAWAL_REFRESH_INTERVAL_MS,
    LIDO_WITHDRAWAL_TIME_URL,
    WSTETH_DECIMALS,
    type LidoDeployment,
} from './lido/lidoDeployments';

export {
    createEthereumSign,
    type EthereumSign,
    type EthereumSignContext,
    type EthereumSignDep,
    type EthereumSignDeps,
    type EthereumSignParams,
    type EthereumSignResult,
} from './signVerify/createEthereumSign';
export {
    createEthereumVerify,
    type EthereumVerify,
    type EthereumVerifyContext,
    type EthereumVerifyDep,
    type EthereumVerifyDeps,
    type EthereumVerifyParams,
    type EthereumVerifyResult,
} from './signVerify/createEthereumVerify';
export { ethereumValidator } from './addressValidator/ethereumAddressValidator';
export {
    type EvmNonceInfo,
    type EvmNonceTransaction,
    type GetEvmNonceInfoFromOwnTransactionsParams,
    getEvmNonceInfo,
    getEvmNonceInfoFromConfirmedNonce,
    getEvmNonceInfoFromOwnTransactions,
    getOwnEvmNonceSets,
    isEvmTransactionSignedByDescriptor,
    isSignedByAccount,
} from './send/evmNonce';
export {
    type ResolveEthereumNonce,
    type ResolveEthereumNonceDeps,
    type ResolveEthereumNonceParams,
    type ResolveEthereumNonceResult,
    createResolveEthereumNonce,
} from './send/resolveEthereumNonce';
export {
    GWEI_DECIMALS,
    fromBigInt,
    fromEther,
    fromGwei,
    fromHex,
    fromIntegerString,
    fromWei,
} from './ethConverter';
export type { DecimalString, Ether, Gwei, HexString, IntegerString, Wei } from './ethereumUnits';
export {
    type EvmApprovalPurpose,
    type EvmTransactionPurpose,
    ensureHexPrefix,
    getEffectiveGasPrice,
    getErc20ApproveSpender,
    getEvmTransactionPurpose,
    getEvmTransactionTextSignature,
    getNativeWrapTxKind,
    getPrecomposedTxWithAccountToken,
    getUnwrapAmountByEthereumDataHex,
    getWalletEvmTransactionPurpose,
    getWrappedNativeTxTarget,
    hasEip1559MaxPriorityFee,
    isEip1559,
    isEvmApprovalTx,
    isEvmApprovalTxByTextSignature,
    isEvmYieldTxByTextSignature,
    isUnwrapNativeTx,
    isWrapNativeTx,
    isYieldVaultTx,
    padLeftEven,
    sanitizeHex,
    strip,
} from './ethUtils';
export {
    EARN_YIELD_CLAIM_PROVIDER,
    getEarnYieldClaimContractAddress,
    isEarnYieldClaimSupported,
} from './earnRewardsProvider';
export {
    ETH_NETWORK_ADDRESSES,
    EVERSTAKE_ETHEREUM_POOL_ADDRESSES,
    type EthNetworkAddresses,
} from './staking/ethereumNetworkAddresses';
export {
    EVERSTAKE_SDK_SOURCE,
    type EthereumStakingLiveStateReason,
    type EthereumStakingLiveStateValidation,
    type EthereumStakingPoolLiveState,
    buildClaimWithdrawRequestData,
    buildStakeData,
    buildUnstakeData,
    claimWithdrawRequest,
    getAdjustedGasLimitConsumption,
    getChangedInternalTx,
    getEthNetworkForWalletSdk,
    getEthereumStakingAddressByType,
    getEthereumStakingLiveStateErrorMessage,
    getInstantStakeType,
    getStakeFormsDefaultValues,
    getStakeTxGasLimit,
    getUnstakeAmountFromCalldata,
    prepareClaimEthTx,
    prepareStakeEthTx,
    prepareUnstakeEthTx,
    simulateUnstake,
    stake,
    transformTx,
    unstake,
    validateEthereumClaimLiveState,
    validateEthereumUnstakeLiveState,
    verifyEthereumStakingCalldata,
    verifyEthereumStakingLiveState,
} from './staking/ethereumStaking';
export {
    MAX_ETH_AMOUNT_FOR_STAKING,
    MIN_ETH_AMOUNT_FOR_STAKING,
    MIN_ETH_BALANCE_FOR_STAKING,
    MIN_ETH_FOR_WITHDRAWALS,
    MIN_THOD_AMOUNT_FOR_STAKING,
    MIN_THOD_BALANCE_FOR_STAKING,
    STAKE_GAS_LIMIT_RESERVE,
    UNSTAKE_INTERCHANGES,
} from './staking/ethereumStakingConstants';
export {
    getSignatureByEthereumDataHex,
    getTxStakeNameByDataHex,
    getUnstakeAmountByEthereumDataHex,
    isClaimTx,
    isStakeTx,
    isStakeTypeTx,
    isSupportedEthStakingNetworkSymbol,
    isUnstakeTx,
    signatureToStakeTypeMap,
} from './staking/ethereumStakingUtils';
export type {
    EthNetwork,
    GetStakeFormsDefaultValuesParams,
    GetStakeTxGasLimitParams,
    PrepareClaimEthTxParams,
    PrepareStakeEthTxParams,
    PrepareUnstakeEthTxParams,
    StakeTxBaseArgs,
    VerifyEthereumStakingLiveStateParams,
} from './staking/types';
