import { type DeviceRootState, selectHasOnlyPortfolioDevice } from '@suite-common/device';
import { type NetworksRootState } from '@suite-common/networks';
import { type PersistentDeviceDataRootState } from '@suite-common/persistent-device-data';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type Network,
    getNetwork,
    isSingleAccountType,
    networksCollection,
} from '@suite-common/wallet-config';
import {
    type Account,
    type AccountKey,
    type DiscoveryTrigger,
    type SuccessfulAccount,
    type TransactionReviewOutput,
} from '@suite-common/wallet-types';
import {
    findAccountsByAddress,
    isAccountDiscoverable,
    isAccountFailed,
} from '@suite-common/wallet-utils';
import { type StaticSessionId, type TrezorConnectCoreMethods } from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { arrayToDictionary, isArrayMember, typedObjectKeys } from '@trezor/utils';

import { type AccountsRootState } from './accounts/accountsReducer';
import {
    selectAccounts,
    selectAccountsByDeviceState,
    selectDeviceAccountsByNetworkSymbol,
    selectIsDeviceAccountless,
    selectVisibleDeviceAccounts,
} from './accounts/accountsSelectors';
import {
    type EvmAccountTarget,
    type EvmAccountType,
    evmAccountTypes,
    indexEvmAccounts,
    isEvmAccountNetwork,
} from './accounts/evmAccountSelectors';
import { type BlockchainRootState } from './blockchain/blockchainReducer';
import { selectEnabledSupportedNetworks } from './device/deviceSelectors';
import { selectHasRunningDiscovery } from './discovery/discoverySelectors';
import { type DiscoveryRootState } from './discovery/discoveryTypes';
import {
    type WalletSettingsRootState,
    selectEnabledNetworks,
    selectIsEvmAccountEnabled,
} from './settings/walletSettingsReducer';

/*
This file is for selectors that reach into more than one wallet-core reduce
to prevent circular dependencies between reducers
*/

export type WalletCoreCompoundRootState = AccountsRootState &
    DeviceRootState &
    PersistentDeviceDataRootState &
    DiscoveryRootState &
    WalletSettingsRootState &
    BlockchainRootState &
    NetworksRootState;
const createMemoizedSelector = createWeakMapSelector.withTypes<WalletCoreCompoundRootState>();

/**
 * Listable accounts are visible, enabled in settings, supported by the device and conventionally sorted.
 * Edge cases: accounts failed to be discovered, or remembered accounts no longer supported by the device.
 */
export const selectAllAccountsToList = createMemoizedSelector(
    [selectVisibleDeviceAccounts, selectEnabledSupportedNetworks],
    (accounts, enabledSupportedNetworks) => {
        const filteredAccounts = accounts.filter(({ symbol }) =>
            enabledSupportedNetworks.includes(symbol),
        );

        return returnStableArrayIfEmpty(filteredAccounts);
    },
);

const emptyEvmAccounts = new Map<AccountKey, Account[]>();

export const selectEvmAccountsByKey = createMemoizedSelector(
    [selectIsEvmAccountEnabled, selectAllAccountsToList],
    (enabled, accounts) => (enabled ? indexEvmAccounts(accounts) : emptyEvmAccounts),
);

type EvmAccountRootState = AccountsRootState &
    WalletSettingsRootState &
    DeviceRootState &
    NetworksRootState;

export const selectEvmAccountMembers = (state: EvmAccountRootState, accountKey?: AccountKey) =>
    returnStableArrayIfEmpty(
        accountKey ? (selectEvmAccountsByKey(state).get(accountKey) ?? []) : [],
    );

/** Networks which could not load this address. Their balance is missing from the EVM total. */
export const selectEvmAccountFailedNetworks =
    createWeakMapSelector.withTypes<EvmAccountRootState>()(
        [
            selectAllAccountsToList,
            (state: EvmAccountRootState, accountKey: AccountKey) =>
                selectEvmAccountMembers(state, accountKey)[0],
        ],
        (accounts, member): NetworkSymbol[] =>
            returnStableArrayIfEmpty(
                accounts
                    .filter(
                        account =>
                            account.failed &&
                            !account.imported &&
                            account.accountType === member?.accountType &&
                            account.path === member.path &&
                            isEvmAccountNetwork(account.symbol),
                    )
                    .map(account => account.symbol),
            ),
    );

export const selectAllSuccessfulAccountsToList = createMemoizedSelector(
    [selectAllAccountsToList],
    (accounts): SuccessfulAccount[] => {
        const filteredAccounts = accounts.filter(account => !account.failed);

        return returnStableArrayIfEmpty(filteredAccounts);
    },
);

type DiscoveryAccountsParam = Parameters<TrezorConnectCoreMethods['discoverAccounts']>[0]['coins'];

const getDeviceAccountsPerEnabledNetwork = (
    state: WalletCoreCompoundRootState,
    deviceState: StaticSessionId,
): { symbol: NetworkSymbol; accounts: Account[] | undefined }[] => {
    const symbols = selectEnabledSupportedNetworks(state);
    const knownAccounts = selectAccountsByDeviceState(state, deviceState);
    const grouped = selectIsEvmAccountEnabled(state);
    const discoverableAccounts = knownAccounts.filter(
        account =>
            isAccountDiscoverable(account) &&
            !(grouped && account.imported && isEvmAccountNetwork(account.symbol)),
    );
    const symbolMap = arrayToDictionary(discoverableAccounts, acc => acc.symbol, true);

    return symbols.map(symbol => ({ symbol, accounts: symbolMap[symbol] }));
};

const getAccountChainsPerAccountType = (network: Network, accounts: Account[]) =>
    Object.entries(arrayToDictionary(accounts, acc => acc.accountType, true)).map(
        ([type, accs]) => {
            // account with the highest index
            const lastAccount = accs.reduce((last, current) =>
                current.index > last.index ? current : last,
            );

            return {
                type,
                lastAccount,
                // failed account with the lowest index; a failed account may sit below other known
                // accounts when a known-accounts refresh fails for some of them (e.g. flaky backend)
                firstFailedAccount: accs
                    .filter(isAccountFailed)
                    .reduce<Account | undefined>(
                        (first, current) =>
                            !first || current.index < first.index ? current : first,
                        undefined,
                    ),
                canDiscoverNextAccount: !lastAccount.empty && !isSingleAccountType(network, type),
            };
        },
    );

const getEvmDerivationPlan = (
    evmNetworks: ReturnType<typeof getDeviceAccountsPerEnabledNetwork>,
    type: EvmAccountType,
) => {
    // A chain that has not scanned this derivation yet differs from a hidden first address.
    const visibleIndexes = new Set<number | undefined>();
    let highestIndex = -1;
    let hasWork = false;

    for (const { accounts } of evmNetworks) {
        let last: Account | undefined;
        let hasFailure = false;
        let visibleIndex = -1;
        for (const account of accounts ?? []) {
            if (account.accountType !== type) continue;
            if (!last || account.index > last.index) last = account;
            if (account.failed) hasFailure = true;
            else if (account.visible) visibleIndex = Math.max(visibleIndex, account.index);
        }

        highestIndex = Math.max(highestIndex, visibleIndex);
        if (hasFailure || (last && !last.empty)) hasWork = true;
        // A failed chain is retried on the next explicit discovery. Retrying on every
        // account update would keep restarting discovery while a backend is offline.
        if (!hasFailure) visibleIndexes.add(last ? visibleIndex : undefined);
    }

    return { type, highestIndex, hasWork, needsBackfill: visibleIndexes.size > 1 };
};

const selectEvmDiscoveryPlan = (
    state: WalletSettingsRootState,
    networks: ReturnType<typeof getDeviceAccountsPerEnabledNetwork>,
) => {
    const evmNetworks = selectIsEvmAccountEnabled(state)
        ? networks.filter(({ symbol }) => isEvmAccountNetwork(symbol))
        : [];
    const plans = evmNetworks.length
        ? evmAccountTypes.map(type => getEvmDerivationPlan(evmNetworks, type))
        : [];

    return { evmNetworks, plans, needsBackfill: plans.some(plan => plan.needsBackfill) };
};

export const selectDiscoveryAccountsParam = (
    state: WalletCoreCompoundRootState,
    deviceState: StaticSessionId,
    knownOnly?: boolean,
    addEvmAccount?: EvmAccountTarget,
): DiscoveryAccountsParam => {
    const networks = getDeviceAccountsPerEnabledNetwork(state, deviceState);
    const { evmNetworks, plans } = selectEvmDiscoveryPlan(state, networks);
    const isAdding = addEvmAccount !== undefined && evmNetworks.length > 0;
    const isRecovering = (!isAdding && !knownOnly) || evmNetworks.some(({ accounts }) => !accounts);
    const minAddressIndex: NonNullable<DiscoveryAccountsParam[number]['minAddressIndex']> = {};

    for (const { type, highestIndex, hasWork, needsBackfill } of plans) {
        const requested = addEvmAccount?.accountType === type;
        const shouldScan = isRecovering || (isAdding ? requested : hasWork || needsBackfill);
        if (!shouldScan) continue;

        // Null scans the path without forcing the first empty Ledger or Legacy address visible.
        const minimum = requested ? Math.max(highestIndex, addEvmAccount.index) : highestIndex;
        minAddressIndex[type] = minimum < 0 ? null : minimum;
    }
    const sharedTypes = typedObjectKeys(minAddressIndex);

    return (isAdding ? evmNetworks : networks).map(({ symbol, accounts }) => {
        const network = getNetwork(symbol);
        const shared = sharedTypes.length > 0 && isEvmAccountNetwork(symbol);
        const options = shared ? { minAddressIndex } : {};

        // A newly enabled network still needs its first scan of every derivation.
        if (!accounts) return { symbol, ...options } as DiscoveryAccountsParam[number];

        const chains = getAccountChainsPerAccountType(network, accounts);
        const known = chains.map(
            ({ type, lastAccount, firstFailedAccount, canDiscoverNextAccount }) => {
                if (firstFailedAccount) return { type, skip: firstFailedAccount.index };
                // A hidden empty address may be used or explicitly added on another chain.
                if (shared && isArrayMember(type, sharedTypes)) {
                    return { type, skip: lastAccount.index + Number(lastAccount.visible) };
                }
                if (canDiscoverNextAccount) return { type, skip: lastAccount.index + 1 };

                return { type };
            },
        );

        if (shared) {
            for (const type of sharedTypes) {
                if (!known.some(entry => entry.type === type)) known.push({ type, skip: 0 });
            }
        }

        return {
            symbol,
            ...options,
            known: isAdding ? known.filter(entry => isArrayMember(entry.type, sharedTypes)) : known,
            knownOnly: isAdding || knownOnly,
        } as DiscoveryAccountsParam[number];
    });
};

export const selectShowRediscoverButton = (
    state: WalletCoreCompoundRootState,
    device?: TrezorDevice,
) => {
    const staticSessionId = device?.state?.staticSessionId;
    if (!staticSessionId) return false;

    if (selectHasRunningDiscovery(state)) return false;

    const symbols = selectEnabledSupportedNetworks(state);
    const accounts = selectAccountsByDeviceState(state, staticSessionId);
    const discoveredNetworks = new Set(accounts.map(account => account.symbol));

    return symbols.some(symbol => !discoveredNetworks.has(symbol));
};

type RediscoveryReason = Extract<
    DiscoveryTrigger,
    'device-connect' | 'coin-toggle' | 'account-update'
>;

/**
 * Why re-discovery is needed (accounts missing), or undefined when it isn't.
 * Warning: this can be slightly expensive computation for large wallets. It isn't viable for memoization, because
 * it depends on every account (with frequent account updates, it would fire too often to be practical).
 */
export const selectRediscoveryReason = (
    state: WalletCoreCompoundRootState,
    device: TrezorDevice,
): RediscoveryReason | undefined => {
    if (selectHasRunningDiscovery(state)) return undefined;

    const staticSessionId = device.state?.staticSessionId;
    if (!staticSessionId || !device.discovered) return 'device-connect';

    const accountsPerNetwork = getDeviceAccountsPerEnabledNetwork(state, staticSessionId);
    if (accountsPerNetwork.some(({ accounts }) => !accounts)) return 'coin-toggle';

    const hasDiscoverableNextAccount = accountsPerNetwork.some(
        ({ symbol, accounts }) =>
            accounts &&
            getAccountChainsPerAccountType(getNetwork(symbol), accounts).some(
                ({ lastAccount, firstFailedAccount, canDiscoverNextAccount }) =>
                    !lastAccount.failed &&
                    canDiscoverNextAccount &&
                    // A shared scan would restart at the failed address and never reach the next one.
                    !(
                        firstFailedAccount &&
                        selectIsEvmAccountEnabled(state) &&
                        isEvmAccountNetwork(symbol)
                    ),
            ),
    );

    if (
        hasDiscoverableNextAccount ||
        selectEvmDiscoveryPlan(state, accountsPerNetwork).needsBackfill
    ) {
        return 'account-update';
    }

    return undefined;
};

export const selectShouldRediscover = (state: WalletCoreCompoundRootState, device: TrezorDevice) =>
    selectRediscoveryReason(state, device) !== undefined;

export const selectAccountsToBeForgotten = (
    state: DiscoveryRootState & AccountsRootState & WalletSettingsRootState,
) => {
    const accounts = selectAccounts(state);
    const enabledNetworks = selectEnabledNetworks(state);
    // find disabled networks
    const disabledNetworks = networksCollection
        .filter(n => !enabledNetworks.includes(n.symbol) || n.isHidden)
        .map(n => n.symbol);
    // find accounts for disabled networks
    const accountsToRemove = accounts.filter(
        a => disabledNetworks.includes(a.symbol) && !a.imported,
    );

    return accountsToRemove;
};

export const selectIsDiscoveredDeviceAccountless = createMemoizedSelector(
    [selectIsDeviceAccountless, selectHasRunningDiscovery],
    (isAccountless, isDiscoveryActive) => isAccountless && !isDiscoveryActive,
);

export const selectHasOnlyEmptyPortfolioTracker = createMemoizedSelector(
    [selectIsDiscoveredDeviceAccountless, selectHasOnlyPortfolioDevice],
    (isDiscoveredAccountless, hasOnlyPortfolio) => isDiscoveredAccountless && hasOnlyPortfolio,
);

/**
 * Memoizing this selector is actually essential for performance, because every select accounts
 * operation is a potential rerender-hell due to the fetchAndUpdateAccountThunk.
 */
export const selectIsTxOutputInternal = createMemoizedSelector(
    [
        selectDeviceAccountsByNetworkSymbol,
        (
            _state: WalletCoreCompoundRootState,
            symbol?: NetworkSymbol,
            output?: TransactionReviewOutput,
        ) => ({
            symbol,
            output,
        }),
    ],
    (accounts, { symbol, output }) => {
        if (!symbol || output?.type !== 'address') return false;
        const matchingAccounts = findAccountsByAddress(symbol, output.value, accounts);

        return matchingAccounts.length > 0;
    },
);
