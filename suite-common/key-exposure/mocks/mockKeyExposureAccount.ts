import { type AccountType } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import {
    type Address as AccountAddress,
    type AccountAddresses,
    type Utxo as AccountUtxo,
} from '@trezor/blockchain-link-types';
import { type Bip43Path } from '@trezor/crypto-utils';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

type MockAccountAddressParams = {
    address: string;
    path: string;
    /** Non-zero means the address has been used as a transaction input. */
    sent?: string;
    received?: string;
    balance?: string;
    transfers?: number;
};

export const mockAccountAddress = ({
    address,
    path,
    sent = '0',
    received = '0',
    balance = '0',
    transfers = 1,
}: MockAccountAddressParams): AccountAddress => ({
    address,
    path,
    transfers,
    balance,
    sent,
    received,
});

type MockAccountUtxoParams = {
    address: string;
    path: string;
    amount: string;
    /** Any 64 hex characters; `getUtxoOutpoint` rejects anything shorter. */
    txid?: string;
    vout?: number;
};

export const mockAccountUtxo = ({
    address,
    path,
    amount,
    txid = 'a'.repeat(64),
    vout = 0,
}: MockAccountUtxoParams): AccountUtxo => ({
    txid,
    vout,
    amount,
    address,
    path,
    blockHeight: 800000,
    confirmations: 10,
});

type MockKeyExposureAccountParams = {
    /** Drives the BIP43 purpose, and with it the script type the exposure tier is read from. */
    path?: Bip43Path;
    accountType?: AccountType;
    symbol?: NetworkSymbol;
    addresses?: AccountAddresses;
    utxo?: AccountUtxo[];
};

export const mockKeyExposureAccount = ({
    path = "m/84'/0'/0'",
    accountType = 'normal',
    symbol = asNetworkSymbol('btc'),
    addresses,
    utxo,
}: MockKeyExposureAccountParams = {}): Account =>
    mockWalletAccount({
        symbol,
        path,
        accountType,
        addresses,
        utxo,
    });
