import type { BlockbookTransaction } from '@trezor/blockchain-link-types';
import type { AccountInfo, ERRORS as CONNECT_ERRORS, DeviceIdentity } from '@trezor/connect-common';
import type { StaticSessionId } from '@trezor/device-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import type { Result } from '@trezor/type-utils';

import type { AccountDescriptor } from '../AccountDescriptor';
import type { AccountType } from '../SuiteCommonNetworkConfig';
import type {
    GeneralPrecomposedTransactionFinal,
    Output,
    RbfTransactionParams,
    WalletAccountTransaction,
} from '../transaction';

export type SignTransactionDevice = DeviceIdentity & {
    useEmptyPassphrase?: boolean;
};

/**
 * Interim bridge for Part 2 of #36040 (moving signing behind `SuiteCommonNetworkModule` while the
 * shared Send form still lives in `@trezor/suite`). Per ADR-003, this cross-network union shape is
 * temporary and will be replaced once Part 3 moves each family's Send UI into its network module.
 */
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

/**
 * Interim account projection for Part 2 of #36040 while the shared Send form still supplies a
 * cross-network account shape; family-specific `misc` fields will move into each network module in
 * Part 3 (ADR-003).
 */
export type SignTransactionAccount = {
    symbol: NetworkSymbol;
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

/**
 * A payment to an address a contact's Trezor attested. With it, the payer's Trezor checks the
 * attestation and the code of the contact's name, and shows the name for the output instead of
 * the bare address.
 */
export type ContactOutputAttestation = {
    address: string;
    /**
     * As the output carries it to the Trezor: the contact's x-only identity `pubkey` and its
     * BIP-340 attestation `signature` of `address`, the `name` the payer's Trezor authorized for the
     * contact and the `mac` that binds them, all hex but the name.
     */
    contact: Required<PROTO.ContactInfo>;
};

export type SignTransactionParams = {
    formState: SignTransactionFormState;
    precomposedTransaction: GeneralPrecomposedTransactionFinal;
    selectedAccount: SignTransactionAccount;
    device: SignTransactionDevice;
    paymentRequests?: PROTO.PaymentRequest[];
    /** Bitcoin only. */
    contactOutputs?: ContactOutputAttestation[];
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

export const toConnectDevice = (device: SignTransactionDevice): SignTransactionDevice => ({
    path: device.path,
    instance: device.instance,
    state: device.state,
    useEmptyPassphrase: device.useEmptyPassphrase,
});

export const connectErrorToSignError = (error: {
    code?: CONNECT_ERRORS.ErrorCode;
    message?: string;
}): SignTransactionError => ({
    error: 'sign-transaction-failed',
    errorCode: error.code,
    message: error.message,
});

/** @serviceContract */
export type SignTransaction<TNetworkSymbol extends string = NetworkSymbol> = (
    symbol: TNetworkSymbol,
    params: SignTransactionParams,
) => Promise<SignTransactionResult>;
