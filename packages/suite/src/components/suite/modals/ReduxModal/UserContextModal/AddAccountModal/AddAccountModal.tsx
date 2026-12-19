import { useCallback, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { selectIsPublic } from '@suite/coinjoin';
import { selectIsDebugModeActive } from '@suite/debug';
import { Translation, useTranslation } from '@suite/intl';
import { preserveModal } from '@suite/modal';
import { selectIsTestnetNetworksEnabled } from '@suite/settings';
import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import { type TrezorDevice } from '@suite-common/suite-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type Network, type NetworkAccount, getNetwork } from '@suite-common/wallet-config';
import {
    accountsActions,
    changeCoinVisibilityThunk,
    changeEvmAccountVisibilityThunk,
    isEvmAccountNetwork,
    isEvmAccountType,
    isGroupableEvmAccount,
    reportWalletBalanceThunk,
    runAdditionalDiscoveryThunk,
    selectAccounts,
    selectAccountsByDeviceState,
    selectEnabledNetworks,
    selectHasRunningDiscovery,
    selectIsEvmAccountEnabled,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getAvailableAccountTypes, prepareNewAccountPayload } from '@suite-common/wallet-utils';
import { Box, Column, Icon, Modal, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { hasBitcoinOnlyFirmware } from '@trezor/device-utils';
import { InfoIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

import { GroupedNetworkList } from '#src/components/suite/NetworkList/GroupedNetworkList';
import { NetworkSettingsSearchInput } from '#src/components/suite/NetworkList/NetworkSettingsSearchInput';
import { AddAccountBannerAboutNetworks } from '#src/components/suite/modals/ReduxModal/UserContextModal/AddAccountModal/AddAccountBannerAboutNetworks';
import { useNetworkSupport } from '#src/hooks/settings/useNetworkSupport';
import { useReduxAccountSearchActions } from '#src/hooks/suite/useAccountSearch';
import { selectAccountSearch } from '#src/reducers/wallet/accountSearchReducer';
import { NoNetworkSearchResults } from '#src/views/settings/SettingsCoins/NoNetworkSearchResults';
import { useNetworkSettingsSearch } from '#src/views/settings/SettingsCoins/useNetworkSettingsSearch';

import { AccountTypeSelect } from './AccountTypeSelect/AccountTypeSelect';
import { AddAccountButton } from './AddAccountButton/AddAccountButton';
import { AddButton } from './AddAccountButton/AddButton';
import { AddEvmAccountRow } from './AddEvmAccountRow';
import { SelectNetwork } from './SelectNetwork';
import {
    getEvmAccountOptions,
    getSortedNetworks,
    getVisibleAccountCounts,
} from './addAccountModalUtils';
import { useNetworkActivationQueue } from './useNetworkActivationQueue';
import { verifyAvailability } from './verifyAvailability';
import { AdvancedCoinSettingsModal } from '../AdvancedCoinSettingsModal/AdvancedCoinSettingsModal';

type AddAccountProps = {
    device: TrezorDevice;
    // Callback when modal is closed, same as any other modal.
    onCancel: () => void;
    // Callback when the add-account flow completed successfully enough to resume the parent flow.
    onConfirm?: () => void;
    symbol?: NetworkSymbol;
    isCoinjoinDisabled?: boolean;
    isBackClickDisabled?: boolean;
    onBack?: () => void;
    // Callback when the flow produced a specific single usable account (not when enabling a pinned network).
    onAddAccount?: (account: Account) => void;
};

export const AddAccountModal = ({
    device,
    onCancel,
    onConfirm,
    symbol,
    onAddAccount,
    onBack,
    isCoinjoinDisabled,
    isBackClickDisabled,
}: AddAccountProps) => {
    const accounts = useSelector(selectAccounts);
    const isDebug = useSelector(selectIsDebugModeActive);
    const isCoinjoinPublic = useSelector(selectIsPublic);
    const enabledNetworkSymbols = useSelector(selectEnabledNetworks);
    const useTestnetNetworks = useSelector(selectIsTestnetNetworksEnabled);
    const allNetworkSymbols = useSelector(selectSupportedNetworkSymbols);
    const { activateNetwork, activatingNetworkSymbols, activationErrors } =
        useNetworkActivationQueue(device);

    const { analytics, dispatch, getState } = useServices(
        injectDesktopAnalytics,
        injectDispatch,
        injectGetState,
    );
    const { translationString } = useTranslation();
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const { setCoinFilter, setSearchString } = useReduxAccountSearchActions();
    const { coinFilter, searchString } = useSelector(selectAccountSearch);

    const closeModalAndNotifyCompletion = useCallback(() => {
        onCancel();
        onConfirm?.();
    }, [onCancel, onConfirm]);

    const resetAccountSearch = (networkSymbol: NetworkSymbol) => {
        // Reset the account search so the new account is visible in the list.
        if (searchString) setSearchString(undefined);
        if (coinFilter.length && !coinFilter.includes(networkSymbol)) {
            // Reset an active filter only when it does not include the added account.
            setCoinFilter([]);
        }
    };

    const reportNewAccountAnalytics = (
        account: Pick<Account, 'accountType' | 'path' | 'symbol'>,
    ) => {
        analytics.report({
            type: events.accountsNewAccountEvent.name,
            payload: {
                type: account.accountType,
                path: account.path,
                symbol: account.symbol,
            },
        });
    };

    const { supportedMainnets, supportedTestnets } = useNetworkSupport();

    const supportedNetworks = [...supportedMainnets, ...supportedTestnets];
    const allTestnetNetworksDisabled = !supportedTestnets.some(network =>
        enabledNetworkSymbols.includes(network.symbol),
    );
    const isBitcoinOnlyFirmware = hasBitcoinOnlyFirmware(device);

    // Applied when changing account in trading exchange receive options context.
    const networkPinned = !!symbol;
    const shouldKeepModalOpen = !networkPinned && !onAddAccount;
    const preselectedNetwork = symbol && supportedNetworks.find(n => n.symbol === symbol);
    // Applied when only BTC is enabled on bitcoin-only firmware.
    const bitcoinOnlyDefaultNetworkSelection =
        isBitcoinOnlyFirmware && supportedMainnets.length === 1 && allTestnetNetworksDisabled
            ? getNetwork('btc')
            : undefined;

    const isCoinjoinVisible = (isCoinjoinPublic || isDebug) && !isCoinjoinDisabled;

    const getAccountTypesForNetwork = useCallback(
        (network?: Network) => {
            if (!network || !enabledNetworkSymbols.includes(network.symbol)) {
                return undefined;
            }

            return getAvailableAccountTypes(network.symbol, {
                isCoinjoinVisible,
                isDebug,
            });
        },
        [enabledNetworkSymbols, isCoinjoinVisible, isDebug],
    );

    const defaultAccountTypeSelectionNetwork =
        preselectedNetwork || bitcoinOnlyDefaultNetworkSelection;
    const initialAccountTypeSelectionNetwork =
        defaultAccountTypeSelectionNetwork &&
        (getAccountTypesForNetwork(defaultAccountTypeSelectionNetwork)?.length ?? 0) > 1
            ? defaultAccountTypeSelectionNetwork
            : undefined;

    const [accountTypeSelectionNetwork, setAccountTypeSelectionNetwork] = useState<
        Network | undefined
    >(initialAccountTypeSelectionNetwork);
    const [selectedAccount, setSelectedAccount] = useState<NetworkAccount | undefined>(undefined);
    const [advancedSettingsSymbol, setAdvancedSettingsSymbol] = useState<
        NetworkSymbol | undefined
    >();
    // TODO after this refactoring, no need to track it here, it will be a selector https://github.com/trezor/trezor-suite/issues/31779
    const [addingAccountNetworkSymbol, setAddingAccountNetworkSymbol] = useState<NetworkSymbol>();
    const addingAccountNetworkSymbolRef = useRef<NetworkSymbol | undefined>(undefined);

    const closeAdvancedSettings = () => setAdvancedSettingsSymbol(undefined);
    const shouldStartAddingAccount = (networkSymbol: NetworkSymbol) => {
        if (addingAccountNetworkSymbolRef.current) {
            return false;
        }

        addingAccountNetworkSymbolRef.current = networkSymbol;
        setAddingAccountNetworkSymbol(networkSymbol);

        return true;
    };
    const finishAddingAccount = () => {
        addingAccountNetworkSymbolRef.current = undefined;
        setAddingAccountNetworkSymbol(undefined);
    };

    const enabledNetworks = supportedNetworks.filter(network =>
        enabledNetworkSymbols.includes(network.symbol),
    );
    const disabledNetworks = supportedNetworks.filter(
        network => !enabledNetworkSymbols.includes(network.symbol),
    );
    // `getSortedNetworks` sorts first enabled, then disabled networks. But we call it only once to maintain
    // a stable order, so that the network rows don't jump around when networks are enabled/disabled.
    const [stableNetworks] = useState(() =>
        getSortedNetworks({
            availableNetworks: [
                ...supportedMainnets,
                ...(useTestnetNetworks ? supportedTestnets : []),
            ],
            enabledNetworkSymbols,
        }),
    );
    const allSearchableNetworks = networkPinned ? [] : stableNetworks;

    const {
        searchQuery,
        hasNoSearchResults,
        filterNetworks,
        handleSearchChange,
        handleSearchClear,
    } = useNetworkSettingsSearch(allSearchableNetworks, { origin: 'add-account' });

    const matches = filterNetworks(stableNetworks);
    const evmEnabled = useSelector(selectIsEvmAccountEnabled);
    const evmNetworks = supportedMainnets
        .map(network => network.symbol)
        .filter(isEvmAccountNetwork);
    const pinnedEvm = evmEnabled && symbol && evmNetworks.includes(symbol) ? symbol : undefined;
    const isEvmEnabled =
        evmEnabled && evmNetworks.every(network => enabledNetworkSymbols.includes(network));
    const canAddEvmAddress =
        isEvmEnabled || (!!pinnedEvm && enabledNetworkSymbols.includes(pinnedEvm));
    const currentType = selectedAccount?.accountType ?? 'normal';
    const isEvmTypeSelection =
        evmEnabled &&
        !!accountTypeSelectionNetwork &&
        isEvmAccountNetwork(accountTypeSelectionNetwork.symbol) &&
        isEvmAccountType(currentType);
    const evmAccountType = isEvmTypeSelection ? currentType : 'normal';
    const { accountCount: evmAccountCount, nextIndex: nextEvmAccountIndex } = getEvmAccountOptions({
        accounts,
        deviceState: device.state?.staticSessionId,
        accountType: evmAccountType,
        pinnedNetwork: pinnedEvm,
    });
    const isPreviousEvmAccountEmpty = canAddEvmAddress && nextEvmAccountIndex === undefined;
    const isAddingEvm =
        !!addingAccountNetworkSymbol && isEvmAccountNetwork(addingAccountNetworkSymbol);
    const accountCounts = useMemo(
        () => getVisibleAccountCounts(accounts, device.state?.staticSessionId),
        [accounts, device.state?.staticSessionId],
    );

    // Collect all empty accounts related to selected device and selected accountType
    const scopedAccounts = accountTypeSelectionNetwork
        ? accounts
              .filter(
                  a =>
                      a.deviceState === device.state?.staticSessionId &&
                      a.symbol === accountTypeSelectionNetwork.symbol &&
                      a.accountType === currentType,
              )
              .toSorted((a, b) => a.index - b.index)
        : [];
    const symbolPinnedEmptyAccounts = preselectedNetwork
        ? accounts
              .filter(
                  a =>
                      a.deviceState === device.state?.staticSessionId &&
                      a.symbol === preselectedNetwork.symbol &&
                      a.accountType === currentType,
              )
              .filter(a => a.empty)
        : [];

    const filterNetworksBySymbol = (items: Network[], networkSymbol?: NetworkSymbol) =>
        networkSymbol ? items.filter(network => network.symbol === networkSymbol) : items;

    const filteredDisabledNetworks = filterNetworksBySymbol(disabledNetworks, symbol);
    const filteredEnabledNetworks = filterNetworksBySymbol(enabledNetworks, symbol);

    const visibleNetworks =
        symbolPinnedEmptyAccounts.length > 0 ? filteredEnabledNetworks : filteredDisabledNetworks;

    const accountTypes = getAccountTypesForNetwork(accountTypeSelectionNetwork);

    // Mirrors the validation of the account-type-selection "Add" button for the inline
    // network-row buttons: disable + explain when an account can't be added (e.g. the
    // previous account is still empty, or the device lacks the capability).
    const getAddDisabledMessage = useCallback(
        (network: Network) => {
            // The inline button only adds an account directly for already-enabled networks
            // with a single account type. Disabled networks just get enabled and multi-type
            // networks open the account-type-selection step, so neither needs this guard.
            if (!enabledNetworkSymbols.includes(network.symbol)) return undefined;

            const networkAccountTypes = getAccountTypesForNetwork(network);
            if (!networkAccountTypes || networkAccountTypes.length > 1) return undefined;

            const defaultAccountTypeName = networkAccountTypes[0]?.accountType ?? 'normal';
            const scopedAccounts = accounts
                .filter(
                    account =>
                        account.deviceState === device.state?.staticSessionId &&
                        account.symbol === network.symbol &&
                        account.accountType === defaultAccountTypeName,
                )
                .toSorted((a, b) => a.index - b.index);
            const unavailableCapability = device.unavailableCapabilities?.[defaultAccountTypeName];

            const disabledMessage = verifyAvailability({ scopedAccounts, unavailableCapability });

            return disabledMessage ? <Translation id={disabledMessage} /> : undefined;
        },
        [
            accounts,
            device.state?.staticSessionId,
            device.unavailableCapabilities,
            enabledNetworkSymbols,
            getAccountTypesForNetwork,
        ],
    );

    function enablePinnedNetwork(network: Network) {
        dispatch(changeCoinVisibilityThunk({ symbol: network.symbol, shouldBeVisible: true }));
        closeModalAndNotifyCompletion();
    }

    const addEvmAccount = async (target: NetworkSymbol | undefined) => {
        const staticSessionId = device.state?.staticSessionId;
        if (
            !staticSessionId ||
            !target ||
            isDiscoveryRunning ||
            activatingNetworkSymbols.length ||
            !shouldStartAddingAccount(target)
        )
            return;

        if (shouldKeepModalOpen) dispatch(preserveModal());

        try {
            // A network-pinned picker has already asked for a new address on that network.
            if (!canAddEvmAddress) {
                await dispatch(changeEvmAccountVisibilityThunk({ shouldBeVisible: true }));
                if (!shouldKeepModalOpen) closeModalAndNotifyCompletion();

                return;
            }

            const index = nextEvmAccountIndex;
            if (index === undefined) return;

            await dispatch(
                runAdditionalDiscoveryThunk({
                    staticSessionId,
                    trigger: 'add-account',
                    addEvmAccount: { accountType: evmAccountType, index },
                }),
            );
            const added = selectAccountsByDeviceState(getState(), staticSessionId).find(
                account =>
                    isGroupableEvmAccount(account) &&
                    account.accountType === evmAccountType &&
                    account.index === index &&
                    (!networkPinned || account.symbol === target),
            );

            if (!added) {
                dispatch(
                    notificationsActions.addToast({
                        type: 'discovery-error',
                        error: translationString('TR_ACCOUNT_EXCEPTION_DISCOVERY_DESCRIPTION'),
                    }),
                );

                return;
            }

            if (!isEvmEnabled) {
                dispatch(changeEvmAccountVisibilityThunk({ shouldBeVisible: true }));
            }
            setAccountTypeSelectionNetwork(undefined);
            setSelectedAccount(undefined);
            resetAccountSearch(added.symbol);
            reportNewAccountAnalytics(added);
            dispatch(
                notificationsActions.addToast({
                    type: 'account-added',
                    networkName: translationString('TR_EVM_ACCOUNT_NAME'),
                }),
            );
            if (!shouldKeepModalOpen) {
                closeModalAndNotifyCompletion();
                onAddAccount?.(added);
            }
        } finally {
            finishAddingAccount();
        }
    };

    type EnableAccountParams = {
        selectedAccount?: NetworkAccount;
        accountTypes?: NetworkAccount[];
    };

    async function enableAccount(
        account: Account,
        {
            selectedAccount: nextSelectedAccount = selectedAccount,
            accountTypes: nextAccountTypes = accountTypes,
        }: EnableAccountParams = {},
    ) {
        if (addingAccountNetworkSymbolRef.current) {
            return;
        }

        if (shouldKeepModalOpen) {
            dispatch(preserveModal());
        }

        const finishEnableAccount = (addedAccount: Account) => {
            resetAccountSearch(addedAccount.symbol);
            reportNewAccountAnalytics(addedAccount);
            dispatch(reportWalletBalanceThunk());
            dispatch(
                notificationsActions.addToast({
                    type: 'account-added',
                    networkName: getNetwork(addedAccount.symbol).name,
                }),
            );

            if (shouldKeepModalOpen) {
                setAccountTypeSelectionNetwork(undefined);
                setSelectedAccount(undefined);

                return;
            }

            closeModalAndNotifyCompletion();
            onAddAccount?.(addedAccount);
        };

        if (!account.visible) {
            dispatch(accountsActions.changeAccountVisibility(account));
            finishEnableAccount(account);

            return;
        }

        if (!shouldStartAddingAccount(account.symbol)) {
            return;
        }

        try {
            const newAccount = await prepareNewAccountPayload({
                accountType: account.accountType,
                networkSymbol: account.symbol,
                index: account.index + 1,
                backendType: account.backendType != 'coinjoin' ? account.backendType : undefined,
                selectedAccount: nextSelectedAccount,
                accountTypes: nextAccountTypes,
                device,
            });

            if (newAccount instanceof Error) {
                dispatch(
                    notificationsActions.addToast({
                        type: 'discovery-error',
                        error: newAccount.message,
                    }),
                );

                return;
            }

            const createAccountAction = accountsActions.createAccount(
                newAccount,
                allNetworkSymbols,
            );
            dispatch(createAccountAction);
            finishEnableAccount(createAccountAction.payload.account);
        } finally {
            finishAddingAccount();
        }
    }

    type AddNewAccountParams = {
        network: Network;
        account: NetworkAccount;
        accountTypes: NetworkAccount[];
    };

    async function addNewAccount({
        network,
        account,
        accountTypes: nextAccountTypes,
    }: AddNewAccountParams) {
        if (!shouldStartAddingAccount(network.symbol)) {
            return;
        }

        if (shouldKeepModalOpen) {
            dispatch(preserveModal());
        }

        try {
            const newAccount = await prepareNewAccountPayload({
                accountType: account.accountType,
                networkSymbol: network.symbol,
                index: 0,
                backendType: account.backendType != 'coinjoin' ? account.backendType : undefined,
                selectedAccount: account,
                accountTypes: nextAccountTypes,
                device,
            });

            if (newAccount instanceof Error) {
                dispatch(
                    notificationsActions.addToast({
                        type: 'discovery-error',
                        error: newAccount.message,
                    }),
                );

                return;
            }

            const createAccountAction = accountsActions.createAccount(
                newAccount,
                allNetworkSymbols,
            );
            dispatch(createAccountAction);
            const addedAccount = createAccountAction.payload.account;
            resetAccountSearch(addedAccount.symbol);
            reportNewAccountAnalytics(addedAccount);
            dispatch(reportWalletBalanceThunk());
            dispatch(
                notificationsActions.addToast({
                    type: 'account-added',
                    networkName: getNetwork(addedAccount.symbol).name,
                }),
            );

            if (shouldKeepModalOpen) {
                setAccountTypeSelectionNetwork(undefined);
                setSelectedAccount(undefined);

                return;
            }

            closeModalAndNotifyCompletion();
            onAddAccount?.(addedAccount);
        } finally {
            finishAddingAccount();
        }
    }

    const handleNetworkSelection = async (networkSymbol?: NetworkSymbol) => {
        if (!networkSymbol) {
            setAccountTypeSelectionNetwork(undefined);

            return;
        }

        const networkToSelect = getNetwork(networkSymbol);

        if (!networkToSelect) {
            return;
        }

        if (!enabledNetworkSymbols.includes(networkToSelect.symbol)) {
            if (networkPinned) {
                enablePinnedNetwork(networkToSelect);
            } else {
                activateNetwork(networkToSelect.symbol);
            }

            return;
        }

        const networkAccountTypes = getAccountTypesForNetwork(networkToSelect);

        if (networkAccountTypes && networkAccountTypes.length > 1) {
            if (!networkPinned) {
                setAccountTypeSelectionNetwork(networkToSelect);
                setSelectedAccount(undefined);
            }

            return;
        }

        const defaultAccountType = networkAccountTypes?.[0];
        const defaultAccountTypeName = defaultAccountType?.accountType ?? 'normal';
        const nextScopedAccounts = accounts
            .filter(
                account =>
                    account.deviceState === device.state?.staticSessionId &&
                    account.symbol === networkToSelect.symbol &&
                    account.accountType === defaultAccountTypeName,
            )
            .toSorted((a, b) => a.index - b.index);
        const defaultAccount = nextScopedAccounts.at(-1);

        if (defaultAccount) {
            await enableAccount(defaultAccount, {
                selectedAccount: defaultAccountType,
                accountTypes: networkAccountTypes,
            });

            return;
        }

        if (!defaultAccountType || !networkAccountTypes) return;

        await addNewAccount({
            network: networkToSelect,
            account: defaultAccountType,
            accountTypes: networkAccountTypes,
        });
    };

    const accountTypeNetworkName = isEvmTypeSelection
        ? translationString('TR_EVM_ACCOUNT_NAME')
        : accountTypeSelectionNetwork?.name;
    const isAccountTypeSelectionStep =
        !!accountTypeNetworkName &&
        !!accountTypeSelectionNetwork &&
        !!accountTypes &&
        accountTypes.length > 1;

    const evmTarget =
        pinnedEvm ?? matches.find(network => isEvmAccountNetwork(network.symbol))?.symbol;
    const canChooseEvmType =
        !networkPinned &&
        canAddEvmAddress &&
        !!evmTarget &&
        (getAccountTypesForNetwork(getNetwork(evmTarget))?.length ?? 0) > 1;

    const evmRow = (
        <AddEvmAccountRow
            networks={evmNetworks}
            canAddAddress={canAddEvmAddress}
            isPreviousAccountEmpty={!canChooseEvmType && isPreviousEvmAccountEmpty}
            enabledNetworks={enabledNetworkSymbols}
            onSettings={!canAddEvmAddress ? setAdvancedSettingsSymbol : undefined}
            accountCount={evmAccountCount}
            isLoading={isAddingEvm || (isDiscoveryRunning && !activatingNetworkSymbols.length)}
            isDisabled={!!addingAccountNetworkSymbol || activatingNetworkSymbols.length > 0}
            onClick={() => {
                if (canChooseEvmType) {
                    void handleNetworkSelection(evmTarget);
                } else {
                    void addEvmAccount(evmTarget);
                }
            }}
        />
    );

    const pinnedNetworkRow = pinnedEvm ? (
        evmRow
    ) : (
        <Column gap={24}>
            <SelectNetwork
                networks={visibleNetworks}
                enabledNetworkSymbols={enabledNetworkSymbols}
                accountCounts={accountCounts}
                addingAccountNetworkSymbol={addingAccountNetworkSymbol}
                handleNetworkSelection={handleNetworkSelection}
                onSettings={setAdvancedSettingsSymbol}
                getAddDisabledMessage={getAddDisabledMessage}
            />
        </Column>
    );

    const getStepConfig = () =>
        isAccountTypeSelectionStep
            ? {
                  heading: (
                      <Translation
                          id="TR_ADD_NETWORK_ACCOUNT"
                          values={{
                              network: accountTypeNetworkName,
                          }}
                      />
                  ),
                  children: (
                      <AccountTypeSelect
                          selectedAccountType={selectedAccount}
                          accountTypes={accountTypes}
                          onSelectAccountType={setSelectedAccount}
                          networkType={accountTypeSelectionNetwork.networkType}
                          networkName={accountTypeNetworkName}
                      />
                  ),
                  onBackClick: !isBackClickDisabled
                      ? () => setAccountTypeSelectionNetwork(undefined)
                      : undefined,
                  bottomContent: isEvmTypeSelection ? (
                      <AddButton
                          networkName={accountTypeNetworkName}
                          isLoading={isAddingEvm || isDiscoveryRunning}
                          disabledMessage={
                              isPreviousEvmAccountEmpty && (
                                  <Translation id="MODAL_ADD_ACCOUNT_NO_EMPTY_ACCOUNT" />
                              )
                          }
                          onClick={() => {
                              void addEvmAccount(accountTypeSelectionNetwork.symbol);
                          }}
                      />
                  ) : (
                      <AddAccountButton
                          network={accountTypeSelectionNetwork}
                          selectedAccount={selectedAccount}
                          scopedAccounts={scopedAccounts}
                          isLoading={
                              addingAccountNetworkSymbol === accountTypeSelectionNetwork.symbol
                          }
                          onEnableAccount={account => {
                              void enableAccount(account, {
                                  selectedAccount,
                                  accountTypes,
                              });
                          }}
                          onAddNewAccount={() => {
                              const account = selectedAccount ?? accountTypes[0];

                              if (!account) return;

                              void addNewAccount({
                                  network: accountTypeSelectionNetwork,
                                  account,
                                  accountTypes,
                              });
                          }}
                      />
                  ),
              }
            : {
                  heading: <Translation id="TR_ADD_ACCOUNT" />,
                  onBackClick: isBackClickDisabled ? undefined : onBack,
                  children: networkPinned ? (
                      pinnedNetworkRow
                  ) : (
                      <Column gap={24}>
                          <NetworkSettingsSearchInput
                              searchQuery={searchQuery}
                              onSearchChange={handleSearchChange}
                              onSearchClear={handleSearchClear}
                              dataTestId="@modal/account/network-search-input"
                              rightContent={
                                  <Tooltip
                                      tooltipMaxWidth={285}
                                      content={
                                          <Translation id="TR_ADD_ACCOUNT_NETWORKS_BANNER_DESCRIPTION" />
                                      }
                                      placement="bottom"
                                  >
                                      <Icon
                                          as={InfoIcon}
                                          size={20}
                                          intent="neutral"
                                          priority="secondary"
                                      />
                                  </Tooltip>
                              }
                          />
                          <Column padding={{ bottom: 8 }}>
                              <AddAccountBannerAboutNetworks />
                              {hasNoSearchResults ? (
                                  <Box padding={{ vertical: 32 }}>
                                      <NoNetworkSearchResults dataTestId="@modal/account/no-networks-found" />
                                  </Box>
                              ) : (
                                  <div inert={isAddingEvm}>
                                      <GroupedNetworkList networks={matches} evmRow={evmRow}>
                                          {networks => (
                                              <SelectNetwork
                                                  networks={networks}
                                                  enabledNetworkSymbols={enabledNetworkSymbols}
                                                  accountCounts={accountCounts}
                                                  activatingNetworkSymbols={
                                                      activatingNetworkSymbols
                                                  }
                                                  addingAccountNetworkSymbol={
                                                      addingAccountNetworkSymbol
                                                  }
                                                  activationErrors={activationErrors}
                                                  handleNetworkSelection={handleNetworkSelection}
                                                  onSettings={setAdvancedSettingsSymbol}
                                                  getAddDisabledMessage={getAddDisabledMessage}
                                              />
                                          )}
                                      </GroupedNetworkList>
                                  </div>
                              )}
                          </Column>
                      </Column>
                  ),
              };

    if (advancedSettingsSymbol) {
        return (
            <AdvancedCoinSettingsModal
                symbol={advancedSettingsSymbol}
                onCancel={closeAdvancedSettings}
                onBackClick={closeAdvancedSettings}
            />
        );
    }

    return <Modal onCancel={onCancel} width={600} {...getStepConfig()} />;
};
