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
    type ResolveEthereumNonce,
    type ResolveEthereumNonceDeps,
    type ResolveEthereumNonceParams,
    type ResolveEthereumNonceResult,
    createResolveEthereumNonce,
} from './send/resolveEthereumNonce';
export {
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
