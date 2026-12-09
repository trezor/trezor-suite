import * as address from './address';
import * as bip32 from './bip32';
import * as bufferutils from './bufferutils';
import { composeTx } from './compose';
import * as crypto from './crypto';
import { deriveAddresses, getXpubOrDescriptorInfo } from './derivation';
import { addDescriptorChecksum } from './descriptors/checksum';
import { createAddressCache, discovery } from './discovery';
import { deriveEthereumAddressFromXpub } from './ethereum';
import * as networks from './networks';
import * as payments from './payments';
import * as script from './script';
import { TxWeightCalculator } from './txWeightCalculator';

export { Transaction } from './transaction';
export { Psbt } from './psbt';

export {
    address,
    bip32,
    bufferutils,
    crypto,
    payments,
    script,
    networks,
    composeTx,
    deriveAddresses,
    getXpubOrDescriptorInfo,
    deriveEthereumAddressFromXpub,
    discovery,
    createAddressCache,
    TxWeightCalculator,
    addDescriptorChecksum,
};

export type { PaymentType } from './derivation';
export type { AddressCache, AddressProvider } from './discovery';
export type { TransactionOptions, TxInput, TxOutput } from './transaction';
export type {
    ComposeInput,
    ComposeOutput,
    ComposeChangeAddress,
    ComposeRequest,
    ComposeResult,
    ComposeResultNonFinal,
    ComposeResultError,
    ComposeResultFinal,
    ComposedTransaction,
    CoinSelectPaymentType,
    ComposeFeePolicy,
    TransactionInputOutputSortingStrategy,
} from './types';
export type { Network } from './networks';
export type { BIP32Interface } from './bip32';
