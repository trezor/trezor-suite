import { type TrezorDevice } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type AccountType,
    type NetworkAccount,
    type NetworkFeature,
    type NetworkSymbolExtended,
    type NetworkType,
    type TrezorConnectBackendType,
    getNetwork,
} from '@suite-common/wallet-config';
import {
    type Account,
    type AccountKey,
    type AccountWithNetworkType,
    type BaseCurrencyAmount,
    type FailedAccount,
    type RatesByKey,
    type SuccessfulAccount,
    asBaseCurrencyAmount,
    createAccountKey,
} from '@suite-common/wallet-types';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import {
    type BaseCurrencyCode,
    NON_DELEGATED_CARDANO_STAKING_INFO,
} from '@trezor/blockchain-link-types';
import {
    type AccountAddress,
    type AccountAddresses,
    type AccountInfo,
    type AccountTransaction,
    type AccountUtxo,
    type DeviceState,
    type PrecomposedTransactionFinalCardano,
    type StaticSessionId,
    type TokenInfo,
} from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import type { Bip43Path, Bip43PathTemplate } from '@trezor/crypto-utils';
import { getDerivationType } from '@trezor/network-cardano-suite-common';
import {
    type AccountDescriptor,
    type GeneralPrecomposedTransactionFinal,
    type PrecomposedTransactionFinal,
    type WalletAccountTransaction,
} from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { SYSTEM_PROGRAM_PUBLIC_KEY } from '@trezor/network-solana/constants';
import { exhaustive } from '@trezor/type-utils';
import { HELP_CENTER_ADDRESSES_URL, HELP_CENTER_TAPROOT_URL } from '@trezor/urls';
import {
    BigNumber,
    type FirmwareDescriptor,
    bufferUtils,
    toFirmwareDescriptor,
    typedObjectKeys,
    unique,
} from '@trezor/utils';

import { convertAmountSubunitsToUnits, formatNetworkAmount } from './amountUtils';
import { isDirectRpcBackendType } from './backendUtils';
import { getDescriptorForNetworkType } from './deviceAddressUtils';
import { sumFiatValues, toFiatCurrency } from './fiatConverterUtils';
import { getFiatRateKey } from './fiatRatesUtils';
import { shouldUppercaseTokenSymbol } from './tokenUtils';
import { isRbfBumpFeeTransaction } from './transactionUtils';

export const isUtxoBased = (
    account: Account,
): account is AccountWithNetworkType<'bitcoin' | 'cardano'> =>
    account.networkType === 'bitcoin' || account.networkType === 'cardano';

export const isAccountSuccessful = (account: Account): account is SuccessfulAccount =>
    !account.failed;

export const isAccountFailed = (account: Account): account is FailedAccount => !!account.failed;

export const isAccountDiscoverable = ({ accountType }: Account) =>
    accountType !== 'imported' && accountType !== 'placeholder' && accountType !== 'coinjoin';

export const shouldSkipFirstAccountIndex = (networkType: NetworkType, accountType: AccountType) =>
    (networkType === 'ethereum' || networkType === 'tron') && accountType === 'ledger';

export const isEvmNetwork = (networkSymbol: NetworkSymbol): boolean =>
    getNetwork(networkSymbol).networkType === 'ethereum';

const getAccountIndexOffset = (networkType: NetworkType, accountType: AccountType): number =>
    shouldSkipFirstAccountIndex(networkType, accountType) ? 1 : 0;

/** NOTE: input addresses' paths sequence must be uninterrupted and start with 0 */
export const sortByBIP44AddressIndex = <T extends { path: string }>(
    pathBase: string,
    addresses: T[],
) => {
    const lookup = addresses.reduce<{ [path: string]: number }>((prev, _, i) => {
        prev[`${pathBase}/${i}`] = i;

        return prev;
    }, {});

    return addresses.slice().sort((a, b) => {
        const { path: aPath } = a;
        const { path: bPath } = b;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const aIndex: number = lookup[aPath];
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const bIndex: number = lookup[bPath];

        return aIndex - bIndex;
    });
};

export const getTitleForCoinjoinAccount = (symbol: NetworkSymbolExtended) => {
    switch (symbol) {
        case 'test':
            return 'TR_NETWORK_PRIVACY_BITCOIN_TESTNET';
        case 'regtest':
            return 'TR_NETWORK_PRIVACY_BITCOIN_REGTEST';
        case 'btc':
        default:
            return 'TR_NETWORK_PRIVACY_BITCOIN';
    }
};

const getAccountTypePrefix = (path: string) => {
    if (typeof path !== 'string') return null;
    const coinType = path.split('/')[2];
    switch (coinType) {
        case `501'`: {
            return 'TR_ACCOUNT_TYPE_SOLANA_BIP44_CHANGE';
        }
        // Bitcoin Cash addresses are displayed in CashAddr format.
        case `145'`: {
            return 'TR_ACCOUNT_TYPE_BIP44_CASHADDR';
        }
        default:
            return null;
    }
};

export const getBip43Type = (path: string) => {
    if (typeof path !== 'string') return 'unknown';
    // https://github.com/bitcoin/bips/blob/master/bip-0043.mediawiki
    const bip43 = path.split('/')[1];
    switch (bip43) {
        case `86'`:
            return 'bip86';
        case `84'`:
            return 'bip84';
        case `49'`:
            return 'bip49';
        case `44'`:
            return 'bip44';
        case `1852'`:
            return 'shelley';
        case `10025'`:
            return 'slip25';
        default:
            return 'unknown';
    }
};

export const substituteBip43Path = (
    bip43PathTemplate: Bip43PathTemplate,
    accountIndex: string | number = '0',
) => bip43PathTemplate.replace('i', String(accountIndex)) as Bip43Path;

type getAccountTypeNameProps = {
    path?: Bip43PathTemplate;
    networkType?: NetworkType;
    accountType?: AccountType;
};

export const getAccountTypeName = ({ path, accountType, networkType }: getAccountTypeNameProps) => {
    if (!networkType) return null;

    if (networkType !== 'bitcoin') {
        switch (accountType) {
            case 'ledger':
                return 'TR_ACCOUNT_TYPE_LEDGER';
            case 'legacy':
                return 'TR_ACCOUNT_TYPE_LEGACY';
            case 'root':
                return 'TR_ACCOUNT_TYPE_ROOT';
            case 'normal':
                return 'TR_ACCOUNT_TYPE_DEFAULT';
            case 'placeholder':
                return 'TR_ACCOUNT_TYPE_DEFAULT';
        }
    }

    switch (accountType) {
        case 'segwit':
            return 'TR_ACCOUNT_TYPE_SEGWIT';
        case 'taproot':
            return 'TR_ACCOUNT_TYPE_TAPROOT';
        case 'normal':
            return 'TR_ACCOUNT_TYPE_BIP84_NAME';
        case 'legacy':
            return 'TR_ACCOUNT_TYPE_LEGACY';
    }

    if (!path) return null;
    // TODO: is this used?

    const bip43 = getBip43Type(path);
    if (bip43 === 'bip86') return 'TR_ACCOUNT_TYPE_BIP86_NAME';
    if (bip43 === 'bip84') return 'TR_ACCOUNT_TYPE_BIP84_NAME';
    if (bip43 === 'bip49') return 'TR_ACCOUNT_TYPE_BIP49_NAME';
    if (bip43 === 'shelley') return 'TR_ACCOUNT_TYPE_SHELLEY';
    if (bip43 === 'slip25') return 'TR_ACCOUNT_TYPE_PRIVACY_NAME';

    return 'TR_ACCOUNT_TYPE_BIP44_NAME';
};

type getAccountTypeTechProps = {
    path: Bip43PathTemplate;
    networkType: NetworkType;
    accountType?: AccountType;
};

export const getAccountTypeTech = ({ path, networkType, accountType }: getAccountTypeTechProps) => {
    const accountTypePrefix = getAccountTypePrefix(path);
    if (accountTypePrefix) return `${accountTypePrefix}_TECH` as const;

    // Only Bitcoin-like networks have address scripts (P2PKH); others use their own encoding.
    switch (networkType) {
        case 'ethereum':
            // Same account types as `getAccountTypeName` and `getAccountTypeDesc`.
            switch (accountType) {
                case 'ledger':
                    return 'TR_ACCOUNT_TYPE_LEDGER_HEX_TECH';
                case 'legacy':
                    return 'TR_ACCOUNT_TYPE_LEGACY_HEX_TECH';
                default:
                    return 'TR_ACCOUNT_TYPE_BIP44_HEX_TECH';
            }
        case 'stellar':
            return 'TR_ACCOUNT_TYPE_BIP44_STRKEY_TECH';
        case 'ripple':
        case 'tron':
            return 'TR_ACCOUNT_TYPE_BIP44_BASE58_TECH';
        case 'bitcoin':
        case 'cardano':
        case 'solana':
            break;
        default:
            return exhaustive(networkType);
    }

    const bip43 = getBip43Type(path);
    if (bip43 === 'bip86') return 'TR_ACCOUNT_TYPE_BIP86_TECH';
    if (bip43 === 'bip84') return 'TR_ACCOUNT_TYPE_BIP84_TECH';
    if (bip43 === 'bip49') return 'TR_ACCOUNT_TYPE_BIP49_TECH';
    if (bip43 === 'shelley') return 'TR_ACCOUNT_TYPE_SHELLEY';
    if (bip43 === 'slip25') return 'TR_ACCOUNT_TYPE_SLIP25_TECH';

    return 'TR_ACCOUNT_TYPE_BIP44_TECH';
};

type getAccountTypeDescProps = {
    path: Bip43PathTemplate;
    accountType?: AccountType;
    networkType?: NetworkType;
};

export const getAccountTypeDesc = ({ path, accountType, networkType }: getAccountTypeDescProps) => {
    switch (accountType) {
        case 'ledger':
            return 'TR_ACCOUNT_TYPE_LEDGER_DESC';
        case 'root':
            return 'TR_ACCOUNT_TYPE_ROOT_DESC';
        case 'legacy':
            if (networkType === 'cardano') {
                return 'TR_ACCOUNT_TYPE_CARDANO_LEGACY_DESC';
            }

            return 'TR_ACCOUNT_TYPE_LEGACY_DESC';
    }

    switch (networkType) {
        case 'ethereum':
        case 'tron':
            return 'TR_ACCOUNT_TYPE_NORMAL_EVM_DESC';
        case 'solana':
            return 'TR_ACCOUNT_TYPE_NORMAL_SOLANA_DESC';
        case 'cardano':
            return 'TR_ACCOUNT_TYPE_NORMAL_CARDANO_DESC';
        case 'ripple':
            return 'TR_ACCOUNT_TYPE_XRP_DESC';
        case 'stellar':
            return 'TR_ACCOUNT_TYPE_STELLAR_DESC';
    }

    const bip43 = getBip43Type(path);
    switch (bip43) {
        case 'bip86':
            return 'TR_ACCOUNT_TYPE_BIP86_DESC';
        case 'bip84':
            return 'TR_ACCOUNT_TYPE_BIP84_DESC';
        case 'bip49':
            return 'TR_ACCOUNT_TYPE_BIP49_DESC';
        case 'slip25':
            return 'TR_ACCOUNT_TYPE_SLIP25_DESC';
    }

    return 'TR_ACCOUNT_TYPE_BIP44_DESC';
};

export const getAccountTypeUrl = (path: string) => {
    const bip43 = getBip43Type(path);
    switch (bip43) {
        case 'bip86':
            return HELP_CENTER_TAPROOT_URL;
        case 'shelley':
            return undefined;
        default:
            return HELP_CENTER_ADDRESSES_URL;
    }
};

/**
 * Compare accounts as they are defined in `networksConfig`, by two criteria:
 * - primary: by network `symbol`
 * - secondary: by `accountType`
 */
export const compareAccountsByCoin = (
    a: Account,
    b: Account,
    supportedNetworks: readonly NetworkSymbol[],
) => {
    // primary sorting: by order of network keys
    const aSymbolIndex = supportedNetworks.indexOf(a.symbol);
    const bSymbolIndex = supportedNetworks.indexOf(b.symbol);
    if (aSymbolIndex !== bSymbolIndex) return aSymbolIndex - bSymbolIndex;

    // when it is sorted by network, sort by order of accountType keys within the same network
    const network = getNetwork(a.symbol);
    // `network` is a union over all networks (some declare `accountTypes: {}`), which would collapse
    // `keyof` to `never`; widening to the field's declared keyset yields `AccountType[]` soundly.
    const orderedAccountTypes = typedObjectKeys(
        network.accountTypes as Partial<Record<AccountType, unknown>>,
    );
    const aAccountTypeIndex = orderedAccountTypes.indexOf(a.accountType);
    const bAccountTypeIndex = orderedAccountTypes.indexOf(b.accountType);

    if (aAccountTypeIndex !== bAccountTypeIndex) return aAccountTypeIndex - bAccountTypeIndex;

    // if both are same, sort by account index
    return a.index - b.index;
};

/**
 * Sort accounts with `compareAccountsByCoin`. Returns a new array, the input is not mutated.
 */
export const sortByCoin = <T extends Account>(
    accounts: T[],
    supportedNetworks: readonly NetworkSymbol[],
) => accounts.toSorted((a, b) => compareAccountsByCoin(a, b, supportedNetworks));

export const findAccountsByNetwork = <T extends Account>(symbol: NetworkSymbol, accounts: T[]) =>
    accounts.filter(a => a.symbol === symbol);

export const findAccountsByDescriptor = (descriptor: string, accounts: Account[]) =>
    accounts.filter(a => a.descriptor === descriptor);

export const findAccountsByAddress = (
    symbol: NetworkSymbol,
    address: string,
    accounts: Account[],
) =>
    accounts
        .filter(account => account.symbol === symbol)
        .filter(a => {
            if (a.addresses) {
                return (
                    a.addresses.used.some(u => u.address === address) ||
                    a.addresses.unused.some(u => u.address === address) ||
                    a.addresses.change.some(u => u.address === address) ||
                    a.descriptor === address
                );
            }

            return a.descriptor === address;
        });

type AccountAddressByPath = { account: Account; address: string };

/**
 * The first account with an address derived at `path`, and that address. An account without an
 * address list has one address, its descriptor, derived at the account path.
 */
export const findAccountAddressByPath = (
    path: string | undefined,
    accounts: Account[],
): AccountAddressByPath | undefined => {
    if (!path) return undefined;

    for (const account of accounts) {
        if (account.addresses) {
            const address = account.addresses.unused
                .concat(account.addresses.used)
                .concat(account.addresses.change)
                .find(a => a.path === path);
            if (address) return { account, address: address.address };
        } else if (account.path === path) {
            return { account, address: account.descriptor };
        }
    }

    return undefined;
};

type GetFirmwareDescriptorOptions = { withChecksum?: boolean };

/** The account descriptor as firmware displays it; `withChecksum` appends its `#<checksum>`. */
export const getFirmwareDescriptor = (
    account: Pick<Account, 'descriptor' | 'descriptorChecksum'>,
    { withChecksum = false }: GetFirmwareDescriptorOptions = {},
): FirmwareDescriptor =>
    toFirmwareDescriptor(account.descriptor, withChecksum ? account.descriptorChecksum : undefined);

/**
 * The account that owns every input of the transaction, or undefined when any input is missing,
 * unknown, or owned by a different account — a single input must not be presented as "the sender"
 * of a multi-party transaction (e.g. coinjoin, payjoin).
 */
export const findTransactionSenderAccount = (
    transaction: Pick<WalletAccountTransaction, 'details' | 'symbol'>,
    accounts: Account[],
): Account | undefined => {
    const inputs = transaction.details?.vin ?? [];
    if (!inputs.length) return undefined;

    let senderAccount: Account | undefined;
    for (const input of inputs) {
        if (!input.addresses?.length) return undefined;
        for (const address of input.addresses) {
            const [account] = findAccountsByAddress(transaction.symbol, address, accounts);
            if (!account || (senderAccount && account.key !== senderAccount.key)) {
                return undefined;
            }
            senderAccount = account;
        }
    }

    return senderAccount;
};

export const findAccountDevice = (account: Account, devices: TrezorDevice[]) =>
    devices.find(d => d.state?.staticSessionId === account.deviceState);

export const getAllAccounts = (
    deviceState: DeviceState | StaticSessionId | undefined,
    accounts: Account[],
) => {
    if (!deviceState) return [];

    return accounts.filter(
        a =>
            (typeof deviceState === 'string'
                ? a.deviceState === deviceState
                : a.deviceState === deviceState.staticSessionId) && a.visible,
    );
};

/**
 * Clear invalid tokens and formats amounts
 *
 * @param {Account['tokens']} tokens
 * @returns {Account['tokens']}
 */
export const enhanceTokens = (tokens: Account['tokens']) => {
    if (!tokens) return [];

    return tokens.map(t => {
        const symbol = t.symbol || t.contract;

        return {
            ...t,
            name: t.name || symbol,
            symbol: shouldUppercaseTokenSymbol(t) ? symbol.toUpperCase() : symbol,
            balance: convertAmountSubunitsToUnits(t.balance || 0, t.decimals),
        };
    });
};

const countAddressTransfers = (transactions: AccountTransaction[]) =>
    transactions
        .flatMap(tx =>
            unique(
                tx.details.vin.concat(tx.details.vout).flatMap(({ addresses }) => addresses ?? []),
            ),
        )
        .reduce(
            (transfers, address) => {
                transfers[address] = (transfers[address] ?? 0) + 1;

                return transfers;
            },
            {} as { [address: string]: number },
        );

export const enhanceAddresses = (
    { addresses, history: { transactions = [] }, page }: AccountInfo,
    {
        networkType,
        index: accountIndex,
        addresses: oldAddresses,
    }: Pick<Account, 'networkType' | 'index' | 'addresses'>,
): AccountAddresses | undefined => {
    // Addresses used in Suite include full derivation path including account index.
    // These addresses are derived on a backend (Blockbook/Blockfrost) from a public key.
    // In bitcoin an account index is encoded directly in a public key, so blockbook will extract it
    // and return full derivation path for each derived address.
    // (https://github.com/trezor/blockbook/blob/b82dc92522eee957b7a139c38269a1844fe102f8/bchain/coins/btc/bitcoinparser.go#L428)
    // Since cardano account public key doesn't encode information about the account index, like Bitcoin does,
    // Blockfrost backend returns partial derivation path where account index is replaced with character 'i'.
    // So we rely on the client (this function) to replace it with correct account index.

    if (!addresses) return undefined;

    switch (networkType) {
        case 'cardano': {
            const replaceAccountIndex = (address: AccountAddress) => ({
                ...address,
                path: substituteBip43Path(address.path as Bip43PathTemplate, accountIndex),
            });

            return {
                ...addresses,
                used: addresses.used.map(replaceAccountIndex),
                unused: addresses.unused.map(replaceAccountIndex),
                change: addresses.change.map(replaceAccountIndex),
            };
        }
        case 'bitcoin': {
            // Pending txs (for counting recently used change addresses) are only
            // on first page of Blockbook getAccountInfo responses (moreover, electrum & coinjoin
            // backends always return page.index = 1)
            if (page?.index !== 1) return oldAddresses ?? addresses;

            const pendingTxs = transactions.filter(({ blockHeight = 0 }) => blockHeight <= 0);
            if (!pendingTxs.length) return addresses;

            const pendingTransfers = countAddressTransfers(pendingTxs);
            const addPendingTransfers = (address: AccountAddress) => ({
                ...address,
                transfers: address.transfers || pendingTransfers[address.address] || 0,
            });

            return {
                ...addresses,
                change: addresses.change.map(addPendingTransfers),
            };
        }
        default:
            return addresses;
    }
};

export const enhanceUtxo = (
    utxos: Account['utxo'],
    networkType: Account['networkType'],
    accountIndex: Account['index'],
): Account['utxo'] => {
    if (!utxos) return undefined;
    if (networkType !== 'cardano') return utxos;

    const enhancedUtxos = utxos.map(utxo => ({
        ...utxo,
        path: substituteBip43Path(utxo.path as Bip43PathTemplate, accountIndex),
    }));

    return enhancedUtxos;
};

export const enhanceHistory = ({
    total,
    unconfirmed,
    tokens,
    addrTxCount,
    txids,
}: AccountInfo['history']): Account['history'] => ({
    total,
    unconfirmed,
    tokens,
    addrTxCount,
    txids,
});

export const areTokenFiatRatesLoading = (
    account: Account,
    baseCurrencyCode: BaseCurrencyCode,
    rates: RatesByKey,
) =>
    (account.tokens ?? []).some(token => {
        const tokenFiatRateKey = getFiatRateKey(
            account.symbol,
            baseCurrencyCode,
            token.contract as TokenAddress,
        );

        // NOTE: designed the rate as loading only if it is loading and NO rate is currently available
        return (
            rates?.[tokenFiatRateKey]?.isLoading &&
            !rates?.[tokenFiatRateKey]?.rate &&
            rates?.[tokenFiatRateKey]?.rate !== 0
        );
    });

type GetTokenFiatBalanceParams = {
    accountSymbol: NetworkSymbol;
    token: TokenInfo;
    baseCurrencyCode: BaseCurrencyCode;
    rates?: RatesByKey;
};

// `null` when the token has no fiat rate, so an unknown value is never shown as zero.
export function getTokenFiatBalance({
    accountSymbol,
    token,
    baseCurrencyCode,
    rates,
}: GetTokenFiatBalanceParams): BaseCurrencyAmount | null {
    const tokenFiatRateKey = getFiatRateKey(
        accountSymbol,
        baseCurrencyCode,
        token.contract as TokenAddress,
    );

    const tokenFiatRate = rates?.[tokenFiatRateKey]?.rate;

    if (tokenFiatRate === undefined) return null;

    return asBaseCurrencyAmount(new BigNumber(token.balance || 0).multipliedBy(tokenFiatRate));
}

export const getAccountTokensFiatBalance = (
    account: Account,
    baseCurrencyCode: BaseCurrencyCode,
    rates?: RatesByKey,
    tokens?: Account['tokens'],
): BaseCurrencyAmount | null => {
    const tokensFiatBalance = sumFiatValues(
        (tokens ?? []).map(token =>
            getTokenFiatBalance({ accountSymbol: account.symbol, token, baseCurrencyCode, rates }),
        ),
    );

    return tokensFiatBalance && asBaseCurrencyAmount(tokensFiatBalance);
};

type GetAccountFiatBalanceParams = {
    account: Account;
    baseCurrencyCode: BaseCurrencyCode;
    rates?: RatesByKey;
    shouldIncludeTokens?: boolean;
    /** What the account holds in staking outside its balance, in the token's smallest unit. */
    stakingBalance?: string;
};

export const getAccountFiatBalance = ({
    account,
    baseCurrencyCode,
    rates,
    shouldIncludeTokens = true,
    stakingBalance,
}: GetAccountFiatBalanceParams) => {
    const coinFiatRateKey = getFiatRateKey(account.symbol, baseCurrencyCode);
    const coinFiatRate = rates?.[coinFiatRateKey];

    if (!coinFiatRate?.rate) return null;

    let totalBalance = new BigNumber(0);

    // account fiat balance
    const accountBalance = toFiatCurrency({
        amount: account.formattedBalance,
        rate: coinFiatRate.rate,
    });
    totalBalance = totalBalance.plus(accountBalance ?? 0);

    // sum fiat value of all tokens
    if (shouldIncludeTokens) {
        const tokensBalance = getAccountTokensFiatBalance(
            account,
            baseCurrencyCode,
            rates,
            account.tokens,
        );
        totalBalance = totalBalance.plus(tokensBalance ?? 0);
    }

    if (stakingBalance !== undefined) {
        const stakingFiatBalance = toFiatCurrency({
            amount: formatNetworkAmount(stakingBalance, account.symbol),
            rate: coinFiatRate.rate,
        });

        totalBalance = totalBalance.plus(stakingFiatBalance ?? 0);
    }

    return asBaseCurrencyAmount(totalBalance);
};

type GetAccountBalanceWithStakingParams = {
    account: Pick<Account, 'symbol' | 'formattedBalance'>;
    /** In the token's smallest unit. */
    stakingBalance: string;
};

// The formatted balance keeps the Ripple and Stellar reserve the available balance leaves out.
export const getAccountBalanceWithStaking = ({
    account,
    stakingBalance,
}: GetAccountBalanceWithStakingParams): string => {
    if (new BigNumber(stakingBalance).isZero()) {
        return account.formattedBalance;
    }

    return new BigNumber(account.formattedBalance)
        .plus(formatNetworkAmount(stakingBalance, account.symbol))
        .toFixed();
};

type GetTotalFiatBalanceParams = {
    deviceAccounts: readonly Account[];
    baseCurrencyCode: BaseCurrencyCode;
    rates?: RatesByKey;
    shouldIncludeTokens?: boolean;
    /** By account key, in the token's smallest unit. */
    stakingBalances?: Partial<Record<AccountKey, string>>;
};

export const getTotalFiatBalance = ({
    deviceAccounts,
    baseCurrencyCode,
    rates,
    shouldIncludeTokens = true,
    stakingBalances,
}: GetTotalFiatBalanceParams) => {
    let instanceBalance = new BigNumber(0);

    deviceAccounts.forEach(account => {
        const accountFiatBalance =
            getAccountFiatBalance({
                account,
                baseCurrencyCode,
                rates,
                shouldIncludeTokens,
                stakingBalance: stakingBalances?.[account.key],
            }) ?? '0';
        instanceBalance = instanceBalance.plus(accountFiatBalance);
    });

    return instanceBalance;
};

export const isTestnet = (symbol: NetworkSymbol) => getNetwork(symbol).testnet;

/**
 * Whether the backend's token list disagrees with what the account stores. Backend balances are in
 * subunits and stored ones in units, so the fresh list goes through the same conversion first. A
 * stored token missing from the fresh list only counts once it has a balance, as a token the user
 * added by hand or has already spent to zero is not reported back on its own.
 */
export const haveTokenBalancesChanged = (
    freshTokens: AccountInfo['tokens'],
    accountTokens: Account['tokens'],
) => {
    const fresh = new Map(
        enhanceTokens(freshTokens).map(token => [token.contract.toLowerCase(), token.balance]),
    );
    const stored = new Map(
        (accountTokens ?? []).map(token => [token.contract.toLowerCase(), token.balance]),
    );

    const freshDiffers = [...fresh].some(([contract, balance]) => stored.get(contract) !== balance);
    const heldTokenGone = [...stored].some(
        ([contract, balance]) => !fresh.has(contract) && new BigNumber(balance || '0').gt(0),
    );

    return freshDiffers || heldTokenGone;
};

/**
 * A direct-RPC backend scans a window of blocks rather than the whole chain. This is the block to
 * send as `from` to reach one step further back, or undefined once nothing older is reachable.
 */
export const getOlderHistoryFrom = (account: Account) =>
    account.networkType === 'ethereum' && isDirectRpcBackendType(account.backendType)
        ? account.misc.olderHistoryFrom
        : undefined;

/** Unix seconds of the oldest block the direct-RPC scan has covered so far. */
export const getHistoryCoveredSince = (account: Account) =>
    account.networkType === 'ethereum' && isDirectRpcBackendType(account.backendType)
        ? account.misc.historyCoveredSince
        : undefined;

/** A direct-RPC backend reports -1 until it has scanned the account's history at least once. */
export const isDirectRpcHistoryUnscanned = (account: Account) =>
    account.networkType === 'ethereum' &&
    isDirectRpcBackendType(account.backendType) &&
    account.history.total === -1;

export type DirectRpcHistoryState = 'unscanned' | 'recentWindowEmpty';

/**
 * A direct-RPC backend has no history before its first scan and only a recent window after it, so
 * an empty list means one of these rather than an account without transactions.
 */
export const getDirectRpcHistoryState = (account: Account): DirectRpcHistoryState | undefined => {
    if (isDirectRpcHistoryUnscanned(account)) {
        return 'unscanned';
    }

    if (account.history.total === 0 && getOlderHistoryFrom(account) !== undefined) {
        return 'recentWindowEmpty';
    }

    return undefined;
};

type SolanaStakingAccounts = NonNullable<AccountInfo['misc']>['solStakingAccounts'];

const getSolanaStakeSnapshotKey = (account: NonNullable<SolanaStakingAccounts>[number]) =>
    JSON.stringify([
        account.status,
        account.stake,
        account.rentExemptReserve,
        account.voterPubkey,
        account.activationEpoch,
        account.isClaimable,
    ]);

export const haveSolanaStakingAccountsChanged = (
    storedAccounts: SolanaStakingAccounts,
    freshAccounts: SolanaStakingAccounts,
) => {
    if (!freshAccounts || freshAccounts === storedAccounts) return false;
    const previousAccounts = storedAccounts ?? [];
    if (previousAccounts.length !== freshAccounts.length) return true;

    // RPC responses can contain the same accounts in a different order.
    const counts = new Map<string, number>();
    for (const account of previousAccounts) {
        const key = getSolanaStakeSnapshotKey(account);
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    for (const account of freshAccounts) {
        const key = getSolanaStakeSnapshotKey(account);
        const count = counts.get(key) ?? 0;
        if (count === 0) return true;
        counts.set(key, count - 1);
    }

    return false;
};

export const isAccountOutdated = (account: Account, freshInfo: AccountInfo) => {
    if (
        // if backend/coin supports addrTxCount, compare it instead of total
        typeof freshInfo.history.addrTxCount === 'number'
            ? // addrTxCount (address/tx pairs) is different than before
              account.history.addrTxCount !== freshInfo.history.addrTxCount
            : // confirmed tx count is different than before
              // (unreliable for different getAccountInfo levels, that's why addrTxCount was added)
              account.history.total !== freshInfo.history.total
    )
        return true;

    // unconfirmed tx count is different than before
    if (account.history.unconfirmed !== freshInfo.history.unconfirmed) return true;

    switch (account.networkType) {
        case 'ripple':
            // different sequence or balance
            return (
                freshInfo.misc!.sequence !== account.misc.sequence ||
                freshInfo.balance !== account.balance ||
                freshInfo.misc!.reserve !== account.misc.reserve
            );
        case 'stellar':
            // different sequence or balance
            return (
                freshInfo.misc!.stellarSequence !== account.misc.stellarSequence ||
                freshInfo.balance !== account.balance ||
                freshInfo.misc!.reserve !== account.misc.reserve ||
                // compare token balances (detect token balance changes)
                JSON.stringify(freshInfo.tokens) !== JSON.stringify(account.tokens)
            );
        case 'ethereum':
            return (
                freshInfo.misc!.nonce !== account.misc.nonce ||
                freshInfo.balance !== account.balance || // balance can change because of beacon chain/internal txs
                JSON.stringify(freshInfo?.misc?.stakingPools) !==
                    JSON.stringify(account?.misc?.stakingPools) ||
                // A plain RPC node has no transaction count to compare, so on direct RPC a token
                // moving is only visible in the token list itself. An unscanned history counts
                // as outdated too, or an account holding only the native asset never gets its
                // transactions fetched.
                (isDirectRpcBackendType(account.backendType) &&
                    (freshInfo.history.total === -1 ||
                        haveTokenBalancesChanged(freshInfo.tokens, account.tokens)))
            );
        case 'cardano': {
            const freshStaking = freshInfo.misc?.staking;

            if (!freshStaking) {
                return false;
            }

            const freshDrep = freshStaking.drep ?? null;
            const storedDrep = account.misc.staking.drep ?? null;

            return (
                // stake address (de)registration
                freshStaking.isActive !== account.misc.staking.isActive ||
                // changed rewards amount (rewards are distributed every epoch (5 days))
                freshStaking.rewards !== account.misc.staking.rewards ||
                // changed stake pool
                freshStaking.poolId !== account.misc.staking.poolId ||
                // changed DRep vote or its (de)registration; `amount` drifts with other delegators
                freshDrep?.drep_id !== storedDrep?.drep_id ||
                freshDrep?.active !== storedDrep?.active ||
                freshDrep?.active_epoch !== storedDrep?.active_epoch
            );
        }
        case 'solana':
            return (
                // compare last transaction signature since the total number of txs may not be fetched fully
                freshInfo.history.txids?.[0] !== account.history.txids?.[0] ||
                // compare last epoch
                freshInfo.misc?.solEpoch !== account.misc?.solEpoch ||
                // Stake accounts can be withdrawn without changing the main account's history.
                haveSolanaStakingAccountsChanged(
                    account.misc?.solStakingAccounts,
                    freshInfo.misc?.solStakingAccounts,
                ) ||
                haveSolanaStakingAccountsChanged(
                    account.misc?.solExternalStakingAccounts,
                    freshInfo.misc?.solExternalStakingAccounts,
                ) ||
                // compare token count (detect added/removed tokens)
                freshInfo.tokens?.length !== account.tokens?.length
            );
        case 'tron':
            return (
                freshInfo.balance !== account.balance ||
                JSON.stringify(freshInfo.misc?.tronResources) !==
                    JSON.stringify(account.misc?.tronResources)
            );
        default:
            return false;
    }
};

type GetAccountSpecificParams = {
    accountInfo: Partial<AccountInfo>;
    networkType: NetworkType;
    storedAccount?: Account;
};

// Used in accountActions and failed accounts
export const getAccountSpecific = ({
    accountInfo,
    networkType,
    storedAccount,
}: GetAccountSpecificParams) => {
    const { misc } = accountInfo;
    if (networkType === 'ripple') {
        return {
            networkType,
            misc: {
                sequence: misc?.sequence ?? 0,
                reserve: misc?.reserve ?? '0',
            },
            marker: accountInfo.marker,
            stellarCursor: undefined,
            page: undefined,
        };
    }

    if (networkType === 'ethereum') {
        return {
            networkType,
            misc: {
                ...misc,
                nonce: misc?.nonce ?? '0',
            },
            marker: undefined,
            stellarCursor: undefined,
            page: accountInfo.page,
        };
    }

    if (networkType === 'cardano') {
        const storedStaking =
            storedAccount?.networkType === 'cardano' ? storedAccount.misc.staking : undefined;

        return {
            networkType,
            misc: {
                staking: misc?.staking ?? storedStaking ?? NON_DELEGATED_CARDANO_STAKING_INFO,
            },
            marker: undefined,
            stellarCursor: undefined,
            page: accountInfo.page,
        };
    }

    if (networkType === 'solana') {
        return {
            networkType,
            misc: {
                rent: misc?.rent,
                solStakingAccounts: misc?.solStakingAccounts,
                solExternalStakingAccounts: misc?.solExternalStakingAccounts,
                solEpoch: misc?.solEpoch,
                owner: misc?.owner,
            },
            marker: undefined,
            stellarCursor: undefined,
            page: accountInfo.page,
        };
    }

    if (networkType === 'stellar') {
        return {
            networkType,
            misc: {
                stellarSequence: misc?.stellarSequence ?? '0',
                baseReserve: misc?.baseReserve ?? '0',
                reserve: misc?.reserve ?? '0',
                ...(misc?.stellarUnreadableContracts && {
                    stellarUnreadableContracts: misc.stellarUnreadableContracts,
                }),
            },
            marker: undefined,
            stellarCursor: accountInfo.stellarCursor,
            page: undefined,
        };
    }

    if (networkType === 'tron') {
        return {
            networkType,
            misc: { ...misc },
            marker: undefined,
            stellarCursor: undefined,
            page: accountInfo.page,
        };
    }

    return {
        networkType,
        misc: undefined,
        marker: undefined,
        stellarCursor: undefined,
        page: accountInfo.page,
    };
};

export const getAccountIdentifier = (account: Account) => ({
    descriptor: account.descriptor,
    symbol: account.symbol,
    deviceState: account.deviceState,
});

export type AccountSearchParams = {
    coinsFilter?: NetworkSymbol[] | NetworkSymbol;

    /** Needs to be mandatory, so it is no forgotten. */
    accountLabel: string;

    /** Return true if the account has token that match the search string */
    tokensMatch?: boolean;

    /**
     * Pre-filtered list of visible (non-hidden, non-unverified) tokens to search against.
     * When provided, replaces account.tokens so that hidden/spam tokens are excluded from search.
     */
    searchableTokens?: TokenInfo[];

    /** Localized account type name as displayed in the account type badge (e.g. "Legacy SegWit"). */
    accountTypeName?: string;
};

export const accountSearchFn = (
    account: Account,
    rawSearchString: string | undefined,
    {
        coinsFilter,
        accountLabel,
        tokensMatch = true,
        searchableTokens,
        accountTypeName,
    }: AccountSearchParams,
) => {
    let coinsFilterArray: NetworkSymbol[] = [];

    if (coinsFilter !== undefined) {
        if (Array.isArray(coinsFilter)) {
            coinsFilterArray = coinsFilter;
        } else {
            coinsFilterArray = [coinsFilter];
        }
    }

    // if coin filter is active and account symbol doesn't match return false and don't continue the search
    const symbolFilterMatch =
        coinsFilterArray.length > 0 ? coinsFilterArray.includes(account.symbol) : true;
    if (!symbolFilterMatch) return false;

    const searchString = rawSearchString?.trim().toLowerCase();
    if (!searchString) return true; // no search string

    const network = getNetwork(account.symbol);

    // helper func for searching in account's addresses
    const matchAddressFn = (u: NonNullable<Account['addresses']>['used'][number]) =>
        u.address.toLowerCase() === searchString;

    const accountNumberMatch = `#${account.index + 1} ${account.accountType}`
        .toLowerCase()
        .includes(searchString);
    const symbolMatch = account.symbol.startsWith(searchString);
    const displaySymbolMatch = network?.displaySymbol.toLowerCase().startsWith(searchString);
    const networkNameMatch = network?.name.toLowerCase().includes(searchString);
    const accountTypeMatch = account.accountType.startsWith(searchString);
    const accountTypeNameMatch = !!accountTypeName?.toLowerCase().includes(searchString);
    const descriptorMatch = account.descriptor.toLowerCase() === searchString;
    const addressMatch = account.addresses
        ? account.addresses.used.find(matchAddressFn) ||
          account.addresses.unused.find(matchAddressFn) ||
          account.addresses.change.find(matchAddressFn)
        : false;
    // find XRP accounts when users types in 'ripple'
    const matchXRPAlternativeName =
        network?.networkType === 'ripple' && 'ripple'.includes(searchString);

    const accountLabelMatch = accountLabel.toLowerCase().includes(searchString);

    // filter tokens by search string and balance greater than zero
    const filterTokens = (token: TokenInfo) =>
        new BigNumber(token.balance || '0').gt(0) &&
        [token.name, token.symbol, token.contract].some(field =>
            field?.toLowerCase().includes(searchString),
        );

    const tokens = searchableTokens ?? account.tokens;
    const tokenMatch = tokensMatch && !!tokens?.some(filterTokens);

    return (
        accountNumberMatch ||
        symbolMatch ||
        displaySymbolMatch ||
        networkNameMatch ||
        accountTypeMatch ||
        accountTypeNameMatch ||
        descriptorMatch ||
        addressMatch ||
        matchXRPAlternativeName ||
        accountLabelMatch ||
        tokenMatch
    );
};
type GetUtxoFromSignedTransactionParams = {
    account: Account;
    receivingAccount?: boolean;
    tx: GeneralPrecomposedTransactionFinal;
    txid: string;
    prevTxid?: string;
};

export const getUtxoFromSignedTransaction = ({
    account,
    receivingAccount,
    tx,
    txid,
    prevTxid,
}: GetUtxoFromSignedTransactionParams) => {
    if (tx.type !== 'final') return [];

    // find utxo to replace
    const replaceUtxo = (prevTxid && account.utxo?.filter(u => u.txid === prevTxid)) || [];

    // remove utxo used by signed transaction or replaced by new tx (rbf)

    const findUtxo = (
        // this little func is needed in order to slightly change type inputs array to stop ts complaining
        // not sure how to do this in more elegant way
        inputs: (
            | PrecomposedTransactionFinalCardano['inputs'][number]
            | PrecomposedTransactionFinal['inputs'][number]
        )[],
    ) =>
        account.utxo?.filter(
            u =>
                !inputs.some(i => i.prev_hash === u.txid && i.prev_index === u.vout) &&
                u.txid !== prevTxid,
        ) || [];

    const utxo = findUtxo(tx.inputs);

    // join all account addresses
    const addresses = account.addresses
        ? account.addresses.unused.concat(account.addresses.used).concat(account.addresses.change)
        : [];

    // append utxo created by this transaction
    tx.outputs.forEach((output, vout) => {
        let addr: AccountAddress | undefined;
        if (!receivingAccount && 'address_n' in output && output.address_n) {
            // find change address
            const serialized = output.address_n.slice(3, 5).join('/');
            addr = account.addresses?.change.find(a => a.path.endsWith(serialized));
        }
        if (!receivingAccount && 'addressParameters' in output && output.addressParameters) {
            // find cardano change address
            addr = account.addresses?.change.find(a => a.path === output.addressParameters.path);
        }
        if ('address' in output) {
            // find self address
            addr = addresses.find(a => a.address === output.address);
        }

        // check if utxo should be added
        // may be spent already in case of rbf
        const utxoSpent =
            prevTxid && !replaceUtxo.some(u => u.address === addr?.address && u.vout === vout);

        if (addr && !utxoSpent) {
            utxo.unshift({
                vout,
                path: addr.path,
                address: addr.address,
                amount: output.amount.toString(),
                blockHeight: 0,
                confirmations: 0,
                txid,
            });
        }
    });

    return utxo;
};

/**
 * Returns concatenation of addresses.unused, addresses.used, addresses.changed
 */
export const getAccountAddresses = (account: Account) =>
    account.addresses
        ? account.addresses.unused.concat(account.addresses.used).concat(account.addresses.change)
        : [];

/**
 * Returns the first change address without transfers. Falls back to the last one if all are used,
 * which should not happen.
 */
export const getUnusedChangeAddress = (changeAddresses: AccountAddress[] = []) =>
    changeAddresses.find(address => !address.transfers) ?? changeAddresses.at(-1);

type GetPendingAccountParams = {
    account: Account;
    receivingAccount?: boolean;
    tx: GeneralPrecomposedTransactionFinal;
    txid: string;
};

// update account before BLOCKCHAIN.NOTIFICATION or BLOCKCHAIN.BLOCK events
// solves race condition between pushing transaction and received notification
export const getPendingAccount = ({
    account,
    receivingAccount,
    tx,
    txid,
}: GetPendingAccountParams): Account => {
    // calculate availableBalance
    let availableBalanceBig = new BigNumber(account.availableBalance);

    const isBumpFeeRbf = isRbfBumpFeeTransaction(tx);

    if (!receivingAccount) {
        availableBalanceBig = availableBalanceBig.minus(
            isBumpFeeRbf ? tx.feeDifference : tx.totalSpent,
        );
    }
    // get utxo
    const utxo = getUtxoFromSignedTransaction({
        account,
        tx,
        txid,
        prevTxid: isBumpFeeRbf ? tx.prevTxid : undefined,
        receivingAccount,
    });

    if (!isBumpFeeRbf) {
        // join all account addresses

        const addresses = getAccountAddresses(account);

        tx.outputs.forEach(output => {
            if ('address' in output) {
                // find self address
                if (addresses.find(a => a.address === output.address)) {
                    // append self outputs to balance
                    availableBalanceBig = availableBalanceBig.plus(output.amount);
                }
            }
        });
    }

    const availableBalance = availableBalanceBig.toString();

    return {
        ...account,
        availableBalance,
        formattedBalance: formatNetworkAmount(availableBalance, account.symbol),
        utxo,
    };
};

export const getNetworkAccountFeatures = ({
    symbol,
    accountType,
}: Pick<Account, 'symbol' | 'accountType'>): NetworkFeature[] => {
    const matchedNetwork = getNetwork(symbol);

    return matchedNetwork.accountTypes[accountType]?.features ?? matchedNetwork.features;
};

export const hasNetworkFeatures = (
    account: Account | undefined,
    features: NetworkFeature | Array<NetworkFeature>,
) => {
    if (!account) {
        return false;
    }

    const networkFeatures = getNetworkAccountFeatures(account);

    const areFeaturesPresent = ([] as NetworkFeature[])
        .concat(features)
        .every(feature => networkFeatures.includes(feature));

    return areFeaturesPresent;
};

// https://developer.bitcoin.org/reference/transactions.html#outpoint-the-specific-part-of-a-specific-output
export const getUtxoOutpoint = (utxo: { txid: string; vout: number }) => {
    if (utxo.txid.length !== 64) {
        throw new Error('Invalid length of txid');
    }
    const hash = bufferUtils.reverseBuffer(Buffer.from(utxo.txid, 'hex'));
    const buffer = Buffer.allocUnsafe(36);
    hash.copy(buffer);
    buffer.writeUInt32LE(utxo.vout, hash.length);

    return buffer.toString('hex');
};

export const isSameUtxo = (a: AccountUtxo, b: AccountUtxo) =>
    a.txid === b.txid && a.vout === b.vout;

/**
 * Returns true if the network uses receive address instead of XPUB.
 */
export const isAddressBasedNetwork = (networkType: NetworkType) => {
    if (networkType === 'bitcoin') return false;
    if (networkType === 'cardano') return false;
    if (networkType === 'ethereum') return true;
    if (networkType === 'tron') return true;
    if (networkType === 'ripple') return true;
    if (networkType === 'solana') return true;
    if (networkType === 'stellar') return true;

    return exhaustive(networkType);
};

export const accountEqualTo = (a: Account) => (b: Account) =>
    a.deviceState === b.deviceState &&
    a.symbol === b.symbol &&
    a.accountType === b.accountType &&
    a.index === b.index &&
    // TODO just to be sure; delete later
    (() => {
        // if the accounts seem equal but the descriptors are different
        if (a.descriptor !== b.descriptor) {
            const { symbol, accountType, index } = a;
            // do not log deviceState or descriptors: they are confidential and would leak into Sentry breadcrumbs
            console.warn('Potentially equal accounts with different descriptors!', {
                symbol,
                accountType,
                index,
            });
        }

        return true;
    })();

/**
 * @deprecated This is only helper function to work with legacy AccountKey. Always prefer
 *             to use `AccountDescriptor`, `NetworkSymbol` and `StaticSessionId` separately.
 */
export const parseAccountKey = (accountKey: AccountKey) => {
    const [accountDescriptor, networkSymbol, deviceStaticSessionId] = accountKey.split('-');

    return {
        accountDescriptor: accountDescriptor as AccountDescriptor,
        networkSymbol: networkSymbol as NetworkSymbol,
        deviceStaticSessionId: deviceStaticSessionId as StaticSessionId,
    };
};

/**
 * Returns a string used as an index to separate txs for given account inside a transactions reducer
 *
 * @deprecated use createAccountKey directly
 */
export const getAccountKey = createAccountKey;
type PrepareNewAccountPayloadParams = {
    accountType: AccountType;
    networkSymbol: NetworkSymbol;
    index: number;
    backendType?: TrezorConnectBackendType;
    selectedAccount?: NetworkAccount;
    accountTypes?: NetworkAccount[];
    device: TrezorDevice;
    // Names the call for `TrezorConnect.cancel`, which then ends this work on the device as well.
    callId?: string;
};

export const prepareNewAccountPayload = async ({
    accountType,
    networkSymbol,
    index,
    backendType,
    selectedAccount,
    accountTypes,
    device,
    callId,
}: PrepareNewAccountPayloadParams) => {
    const network = getNetwork(networkSymbol);
    const networkAccount =
        selectedAccount ?? accountTypes?.find(v => v.accountType === accountType);

    const accountIndex = index + getAccountIndexOffset(network.networkType, accountType);

    const newPath = networkAccount?.bip43Path.replace('i', String(accountIndex));

    if (!newPath || !device.state?.staticSessionId) return new Error('Missing path');

    const descriptorResult = await getDescriptorForNetworkType({
        path: newPath,
        coin: networkSymbol,
        networkType: network.networkType,
        derivationType:
            network.networkType === 'cardano' ? getDerivationType(accountType) : undefined,
        device: {
            path: device.path,
            instance: device.instance,
            state: device.state,
            useEmptyPassphrase: device.useEmptyPassphrase,
        },
        callId,
    });

    if (!descriptorResult.success) return new Error(descriptorResult.error.message);

    const { descriptor, ...deviceAccountDetails } = descriptorResult.payload;
    const res = await TrezorBlockchain.getAccountInfo({
        descriptor,
        coin: asCoinSymbol(networkSymbol),
        details: 'txs',
        protocols: network.networkType === 'ethereum' ? ['erc4626'] : undefined,
    });

    if (!res.success) return new Error(res.error.message);

    return {
        accountInfo: { ...res.payload, ...deviceAccountDetails },
        visible: true,
        deviceState: device.state.staticSessionId,
        symbol: networkSymbol,
        index,
        accountType,
        path: newPath as Bip43Path,
        backendType,
    };
};

export const isProgramDerivedAccount = (data: AccountInfo) =>
    !(data?.misc?.owner === SYSTEM_PROGRAM_PUBLIC_KEY || data?.misc?.owner === undefined);

export function filterAccountsByNetworkSymbol<T extends Account>(
    accounts: T[],
    networkSymbol: NetworkSymbol | undefined,
): T[] {
    return networkSymbol ? findAccountsByNetwork(networkSymbol, accounts) : accounts;
}

export const getAccountsWithSomeTransactionHistory = (accounts: Account[]) =>
    accounts.filter(account => account.history.total + (account.history.unconfirmed || 0));

export const getAvailableAccountTypes = (
    networkSymbol: NetworkSymbol,
    options: {
        isCoinjoinVisible?: boolean;
        isDebug?: boolean;
    } = { isCoinjoinVisible: false, isDebug: false },
): NetworkAccount[] => {
    const { isCoinjoinVisible, isDebug } = options;
    const network = getNetwork(networkSymbol);

    const defaultAccount: NetworkAccount = {
        bip43Path: network.bip43Path,
        accountType: 'normal',
    };
    const otherAccounts = Object.values(network.accountTypes)
        /**
         * Filter out coinjoin account type if it is not visible.
         * Visibility of coinjoin account type depends on coinjoin feature config in message system.
         * By default it is visible publicly, but it can be remotely hidden under debug menu.
         */
        .filter(({ backendType }) => backendType !== 'coinjoin' || isCoinjoinVisible)
        .filter(({ isDebugOnlyAccountType }) => !isDebugOnlyAccountType || isDebug);

    // the default account is expected to be the first one
    return [defaultAccount, ...otherAccounts];
};
