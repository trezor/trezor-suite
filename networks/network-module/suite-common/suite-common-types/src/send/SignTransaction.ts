import type { BlockbookTransaction } from '@trezor/blockchain-link-types';
import type { AccountInfo, ERRORS as CONNECT_ERRORS, DeviceIdentity } from '@trezor/connect-common';
import type { StaticSessionId } from '@trezor/device-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import type { Result } from '@trezor/type-utils';

import type { AccountDescriptor } from '../AccountDescriptor';
import type { AccountType, NetworkType } from '../SuiteCommonNetworkConfig';
import type {
    GeneralPrecomposedTransactionFinal,
    Output,
    RbfTransactionParams,
    WalletAccountTransaction,
} from '../transaction';

export type SignTransactionDevice = DeviceIdentity & {
    useEmptyPassphrase?: boolean;
};

export type SignTransactionFormState = {
    outputs: readonly Pick<Output, 'address' | 'resolvedAddress' | 'amount'>[];
    feeLimit?: string;
    bitcoinLocktimeBlockHeight?: string;
    bitcoinLocktimeDatetime?: string;
    ethereumNonce?: string;
    transactionData?: string;
    destinationTag?: string;
    rbfParams?: RbfTransactionParams;
};

export type SignTransactionAccount = {
    symbol: NetworkSymbol;
    networkType: NetworkType;
    path: string;
    descriptor: AccountDescriptor;
    accountType: AccountType;
    deviceState: StaticSessionId;
    unlockPath?: PROTO.UnlockPath;
    addresses?: AccountInfo['addresses'];
    misc?: {
        nonce?: string;
        sequence?: number;
        stellarSequence?: string;
        [key: string]: unknown;
    };
};

export type SignTransactionParams = {
    formState: SignTransactionFormState;
    precomposedTransaction: GeneralPrecomposedTransactionFinal;
    selectedAccount: SignTransactionAccount;
    device: SignTransactionDevice;
    paymentRequests?: PROTO.PaymentRequest[];
};

export type GetIsAddressChunkified = () => boolean;
export type GetIsAddressChunkifiedDep = {
    getIsAddressChunkified: GetIsAddressChunkified;
};

export type GetBitcoinAmountUnit = () => PROTO.AmountUnit;
export type GetBitcoinAmountUnitDep = {
    getBitcoinAmountUnit: GetBitcoinAmountUnit;
};

export type GetConsensusBranchId = (symbol: NetworkSymbol) => number | undefined;
export type GetConsensusBranchIdDep = {
    getConsensusBranchId: GetConsensusBranchId;
};

export type GetAccountTransactions = (
    account: Pick<SignTransactionAccount, 'descriptor' | 'symbol' | 'deviceState'>,
) => readonly WalletAccountTransaction[];
export type GetAccountTransactionsDep = {
    getAccountTransactions: GetAccountTransactions;
};

export type GetBlockchainUrl = (symbol: NetworkSymbol) => string | undefined;
export type GetBlockchainUrlDep = {
    getBlockchainUrl: GetBlockchainUrl;
};

export type StoreResolvedEthereumNonce = (nonce: string) => void;
export type StoreResolvedEthereumNonceDep = {
    storeResolvedEthereumNonce: StoreResolvedEthereumNonce;
};

export type SignTransactionSuccess = {
    serializedTx: string;
    signedTransaction?: BlockbookTransaction;
};

export type SignTransactionError = {
    error: 'sign-transaction-failed';
    errorCode?: CONNECT_ERRORS.ErrorCode;
    message?: string;
};

export type SignTransactionResult = Result<SignTransactionSuccess, SignTransactionError>;

/** @serviceContract */
export type SignTransaction<TNetworkSymbol extends string = NetworkSymbol> = (
    symbol: TNetworkSymbol,
    params: SignTransactionParams,
) => Promise<SignTransactionResult>;
