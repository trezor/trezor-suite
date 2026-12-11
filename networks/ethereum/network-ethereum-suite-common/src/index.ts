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

export { LidoContractReads, type LidoWithdrawalRequestStatus } from './lido/lidoContractReads';
export {
    getLidoDeployment,
    LIDO_MAX_STETH_WITHDRAWAL_AMOUNT,
    LIDO_MIN_STETH_WITHDRAWAL_AMOUNT,
    LIDO_REFERRAL_ADDRESS,
    LIDO_WITHDRAWAL_NFT,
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
