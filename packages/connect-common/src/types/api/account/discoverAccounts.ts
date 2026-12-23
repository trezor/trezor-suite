import { MessagesSchema as PROTO } from '@trezor/protobuf';

import type { GetAccountInfo } from './getAccountInfo';
import { EVM_PATHS } from '../../../constants/network';
import type { AccountInfo } from '../../account';
import type { EntropyCheckResult } from '../../device';
import type { Params, Response } from '../../params';

const evmAccountTypes = <S extends string>(symbol: S) =>
    [
        { symbol, type: 'normal', path: EVM_PATHS.normal },
        { symbol, type: 'ledger', path: EVM_PATHS.ledger },
        { symbol, type: 'legacy', path: EVM_PATHS.legacy },
    ] as const;

export const EVM_ACCOUNT_TYPES = [
    ...evmAccountTypes('eth'),
    ...evmAccountTypes('arc'),
    ...evmAccountTypes('pol'),
    ...evmAccountTypes('bsc'),
    ...evmAccountTypes('arb'),
    ...evmAccountTypes('base'),
    ...evmAccountTypes('op'),
    ...evmAccountTypes('rhc'),
    ...evmAccountTypes('hype'),
    ...evmAccountTypes('avax'),
] as const;

export const ACCOUNT_TYPES = [
    { symbol: 'btc', type: 'normal', path: "m/84'/0'/i'" },
    { symbol: 'btc', type: 'taproot', path: "m/86'/0'/i'" },
    { symbol: 'btc', type: 'segwit', path: "m/49'/0'/i'" },
    { symbol: 'btc', type: 'legacy', path: "m/44'/0'/i'" },
    { symbol: 'test', type: 'normal', path: "m/84'/1'/i'" },
    { symbol: 'test', type: 'taproot', path: "m/86'/1'/i'" },
    { symbol: 'test', type: 'segwit', path: "m/49'/1'/i'" },
    { symbol: 'test', type: 'legacy', path: "m/44'/1'/i'" },
    { symbol: 'regtest', type: 'normal', path: "m/84'/1'/i'" },
    { symbol: 'regtest', type: 'taproot', path: "m/86'/1'/i'" },
    { symbol: 'regtest', type: 'segwit', path: "m/49'/1'/i'" },
    { symbol: 'regtest', type: 'legacy', path: "m/44'/1'/i'" },
    // Independent discovery keeps its original account types on clients without grouped EVM accounts.
    ...EVM_ACCOUNT_TYPES.filter(
        account =>
            account.type === 'normal' ||
            (account.type === 'ledger' && account.symbol !== 'arc') ||
            (account.type === 'legacy' && account.symbol === 'eth'),
    ),
    { symbol: 'tsep', type: 'legacy', path: "m/44'/1'/0'/0/i" },
    { symbol: 'thod', type: 'legacy', path: "m/44'/1'/0'/0/i" },
    { symbol: 'tsep', type: 'normal', path: "m/44'/60'/0'/0/i" },
    { symbol: 'thod', type: 'normal', path: "m/44'/60'/0'/0/i" },
    { symbol: 'tarc', type: 'normal', path: "m/44'/60'/0'/0/i" },
    { symbol: 'sol', type: 'normal', path: "m/44'/501'/i'/0'" },
    { symbol: 'sol', type: 'ledger', path: "m/44'/501'/i'" },
    { symbol: 'sol', type: 'root', path: "m/44'/501'" },
    { symbol: 'dsol', type: 'normal', path: "m/44'/501'/i'/0'" },
    { symbol: 'dsol', type: 'root', path: "m/44'/501'" },
    { symbol: 'trx', type: 'normal', path: "m/44'/195'/0'/0/i" },
    { symbol: 'trx', type: 'ledger', path: "m/44'/195'/i'/0/0" },
    { symbol: 'ttrx', type: 'normal', path: "m/44'/195'/0'/0/i" },
    { symbol: 'ada', type: 'normal', path: "m/1852'/1815'/i'" },
    { symbol: 'ada', type: 'legacy', path: "m/1852'/1815'/i'" },
    { symbol: 'ada', type: 'ledger', path: "m/1852'/1815'/i'" },
    { symbol: 'etc', type: 'normal', path: "m/44'/61'/0'/0/i" },
    { symbol: 'xrp', type: 'normal', path: "m/44'/144'/i'/0/0" },
    { symbol: 'txrp', type: 'normal', path: "m/44'/144'/i'/0/0" },
    { symbol: 'ltc', type: 'normal', path: "m/84'/2'/i'" },
    { symbol: 'ltc', type: 'segwit', path: "m/49'/2'/i'" },
    { symbol: 'ltc', type: 'legacy', path: "m/44'/2'/i'" },
    { symbol: 'bch', type: 'normal', path: "m/44'/145'/i'" },
    { symbol: 'doge', type: 'normal', path: "m/44'/3'/i'" },
    { symbol: 'zec', type: 'normal', path: "m/44'/133'/i'" },
    { symbol: 'xlm', type: 'normal', path: "m/44'/148'/i'" },
    { symbol: 'txlm', type: 'normal', path: "m/44'/148'/i'" },
] as const;

export const CARDANO_DERIVATIONS = {
    normal: PROTO.CardanoDerivationType.ICARUS,
    legacy: PROTO.CardanoDerivationType.ICARUS_TREZOR,
    ledger: PROTO.CardanoDerivationType.LEDGER,
} as const;

type EvmAccountType = (typeof EVM_ACCOUNT_TYPES)[number];
export type AccountTypeItem = (typeof ACCOUNT_TYPES)[number] | EvmAccountType;

type DistributivePick<T, K extends keyof T> = T extends T ? Pick<T, K> : never;

export type AccountTypeKey = DistributivePick<AccountTypeItem, 'symbol' | 'type'>;

type CoinParam<T extends AccountTypeKey['symbol'] = AccountTypeKey['symbol']> = T extends T
    ? {
          symbol: T;
          known?: { type: Extract<AccountTypeKey, { symbol: T }>['type']; skip?: number }[];
          knownOnly?: boolean;
          /** Share each listed derivation across networks. Null means no address is visible yet. */
          minAddressIndex?: Partial<Record<EvmAccountType['type'], number | null>>;
      }
    : never;

type DiscoverAccountsParams = {
    coins: CoinParam[];
    entropyCheckResult?: EntropyCheckResult;
};

type ProgressBaseType = AccountTypeKey & { index: number; path: string };
type DiscoveryError = { failed: true; error: string; code?: string };
export type DiscoverAccountsProgressOk = ProgressBaseType &
    AccountInfo & { failed: false; last: boolean };
export type DiscoverAccountsProgressError = ProgressBaseType & DiscoveryError;
export type DiscoverAccountsProgress = DiscoverAccountsProgressOk | DiscoverAccountsProgressError;

type DiscoverAccountsResult = {
    empty: number;
    nonempty: number;
    failed: number;
};

/** Params of a getAccountInfo call that discoverAccounts asks its caller to make. */
export type DiscoveryAccountInfoParams = Pick<GetAccountInfo, 'coin'> & {
    descriptor: string;
    /** Set when only whether the account is used matters; otherwise the caller picks the details. */
    details?: 'basic';
};

/**
 * Discovers the accounts on the device. Every account it reads is asked for in a
 * `UI_REQUESTS.REQUEST_DISCOVERY_ACCOUNT_INFO` request, which the caller answers with
 * `UI_RESPONSE.RECEIVE_DISCOVERY_ACCOUNT_INFO` and the response of the getAccountInfo call.
 * Used by Trezor Suite only.
 */
export declare function discoverAccounts(
    params: Params<DiscoverAccountsParams>,
): Response<DiscoverAccountsResult>;
