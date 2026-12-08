import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type UseFormReturn, useForm, useWatch } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { type CryptoId } from 'invity-api';

import {
    type HiddenAccountsRootState,
    selectHiddenAccountIds,
    selectSelectedAccountKey,
} from '@suite/account';
import { selectIsDebugModeActive } from '@suite/debug';
import { selectSelectedDevice } from '@suite-common/device';
import { injectAddressValidator, selectSupportedNetworkSymbols } from '@suite-common/networks';
import { filterOutHiddenAccountsIfAnyShown } from '@suite-common/suite-sync';
import {
    type TradingType,
    cryptoIdToNetworkSymbol,
    getUnusedAddressFromAccount,
    selectTradingBuyExtraField,
    selectTradingBuyReceiveAccountKey,
    selectTradingBuyReceiveAddress,
    selectTradingExchangeAccountKey,
    selectTradingExchangeReceiveAccountKey,
    selectTradingExchangeReceiveAddress,
    tradingBuyActions,
    tradingExchangeActions,
} from '@suite-common/trading';
import {
    type AccountsRootState,
    selectAccountByKey,
    selectAccounts,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { filterReceiveAccounts } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useNetworkSupport } from '#src/hooks/settings/useNetworkSupport';
import { type TradingVerifyFormProps } from '#src/types/trading/tradingVerify';

import { useAccountAddressDictionary } from '../../useAccounts';

type UseTradingReceiveAddressProps = {
    cryptoId?: CryptoId;
    nonSuiteAccount: boolean;
    type: TradingType;
};

export const useTradingReceiveAddress = ({
    type,
    cryptoId,
    nonSuiteAccount,
}: UseTradingReceiveAddressProps) => {
    const { addressValidator, dispatch } = useServices(injectAddressValidator, injectDispatch);
    const accounts = useSelector(selectAccounts);
    const walletSelectedAccountKey = useSelector(selectSelectedAccountKey);
    const device = useSelector(selectSelectedDevice);
    const hiddenAccountIds = useSelector((state: HiddenAccountsRootState) =>
        selectHiddenAccountIds(state, device?.state?.staticSessionId ?? null),
    );
    const sendAccountKey = useSelector(selectTradingExchangeAccountKey);

    const persistedExchangeReceiveAccountKey = useSelector(selectTradingExchangeReceiveAccountKey);
    const persistedBuyReceiveAccountKey = useSelector(selectTradingBuyReceiveAccountKey);

    const persistedExchangeReceiveAddress = useSelector(selectTradingExchangeReceiveAddress);
    const persistedBuyReceiveAddress = useSelector(selectTradingBuyReceiveAddress);
    const persistedBuyExtraField = useSelector(selectTradingBuyExtraField);

    const [persistedReceiveAccountKey, persistedReceiveAddress, persistedExtraField] =
        type === 'exchange'
            ? [persistedExchangeReceiveAccountKey, persistedExchangeReceiveAddress, undefined]
            : [persistedBuyReceiveAccountKey, persistedBuyReceiveAddress, persistedBuyExtraField];

    const isDebug = useSelector(selectIsDebugModeActive);

    const symbol = cryptoId && cryptoIdToNetworkSymbol(cryptoId);
    const { supportedMainnets, supportedTestnets } = useNetworkSupport();

    const methods = useForm<TradingVerifyFormProps>({
        mode: 'onChange',
    });

    const [selectedAccount, setSelectedAccount] = useState<Account | null | undefined>(undefined);
    const [hasSelectionInitialized, setHasSelectionInitialized] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState<boolean | undefined>(undefined);

    const prevCryptoIdRef = useRef<CryptoId | undefined>(undefined);

    const receiveAccount = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, selectedAccount?.key),
    );
    const supportedNetworks = useSelector(selectSupportedNetworkSymbols);

    const isSupportedNetwork = [...supportedMainnets, ...supportedTestnets].some(
        network => network.symbol === symbol,
    );

    const suiteReceiveAccounts = useMemo(() => {
        const receiveAccounts = filterReceiveAccounts({
            accounts,
            supportedNetworks,
            deviceState: device?.state?.staticSessionId,
            symbol,
            isDebug,
        });
        // Hidden accounts are offered only when the network has no other one to receive to.
        const pickableAccounts = filterOutHiddenAccountsIfAnyShown(
            receiveAccounts,
            hiddenAccountIds,
        );

        if (pickableAccounts === receiveAccounts) return receiveAccounts;

        // An account the user chose stays even when hidden: the persisted receive account (set
        // when trading starts from an account), the account they came from, and a swap's own
        // send account, so a swap can still receive into it.
        const chosenAccountKeys = new Set([
            persistedReceiveAccountKey,
            walletSelectedAccountKey,
            type === 'exchange' ? sendAccountKey : undefined,
        ]);
        const pickableAccountKeys = new Set(pickableAccounts.map(account => account.key));

        return receiveAccounts.filter(
            account => pickableAccountKeys.has(account.key) || chosenAccountKeys.has(account.key),
        );
    }, [
        accounts,
        hiddenAccountIds,
        symbol,
        device?.state?.staticSessionId,
        isDebug,
        supportedNetworks,
        persistedReceiveAccountKey,
        walletSelectedAccountKey,
        sendAccountKey,
        type,
    ]);

    const canAddSuiteAccount = isSupportedNetwork;
    const canUseNonSuiteAccount = nonSuiteAccount;
    const hasSuiteReceiveAccount = !!suiteReceiveAccounts?.length;

    const selectSuiteAccount = useCallback(
        (account: Account) => {
            setSelectedAccount(account);
            setHasSelectionInitialized(true);
            const { address } = getUnusedAddressFromAccount(account);
            methods.setValue('address', address, { shouldValidate: true });
            methods.setValue('extraField', '', { shouldValidate: true });
        },
        [methods],
    );

    const onChangeAccount = (account: Account) => {
        setIsMenuOpen(undefined);
        selectSuiteAccount(account);
    };

    const selectNonSuiteAddress = useCallback(
        (address: string, extraFieldValue?: string) => {
            setSelectedAccount(null);
            setHasSelectionInitialized(true);
            methods.setValue('address', address, { shouldValidate: true });
            methods.setValue('extraField', extraFieldValue ?? '', { shouldValidate: true });
        },
        [methods],
    );

    useEffect(() => {
        if (!sendAccountKey || hasSelectionInitialized) {
            return; // Don't override user selection
        }

        const sendAccount =
            type === 'exchange'
                ? accounts.find(account => account.key === sendAccountKey)
                : undefined;

        if (sendAccount?.symbol !== symbol) return;

        const matchingAccount = suiteReceiveAccounts?.find(
            account =>
                (account.key === sendAccountKey || account.symbol === symbol) &&
                account.index === sendAccount?.index,
        );

        if (!matchingAccount) return;

        selectSuiteAccount(matchingAccount);
    }, [
        sendAccountKey,
        symbol,
        accounts,
        suiteReceiveAccounts,
        hasSelectionInitialized,
        type,
        selectSuiteAccount,
    ]);

    useEffect(() => {
        const isNewAsset =
            prevCryptoIdRef.current !== undefined && prevCryptoIdRef.current !== cryptoId;
        prevCryptoIdRef.current = cryptoId;

        if (isNewAsset) {
            setSelectedAccount(undefined);
            setHasSelectionInitialized(false);
            methods.setValue('address', '', { shouldValidate: false });
            methods.setValue('extraField', '', { shouldValidate: false });
        }

        if (!symbol) return;
        if (hasSelectionInitialized && !isNewAsset) return;

        if (
            !isNewAsset &&
            !persistedReceiveAccountKey &&
            persistedReceiveAddress &&
            canUseNonSuiteAccount
        ) {
            let isValidForCurrentSymbol: boolean;

            try {
                isValidForCurrentSymbol = addressValidator.isAddressValid(
                    symbol,
                    persistedReceiveAddress,
                );
            } catch {
                isValidForCurrentSymbol = false;
            }

            if (isValidForCurrentSymbol) {
                selectNonSuiteAddress(persistedReceiveAddress, persistedExtraField);

                return;
            }
        }

        if (!hasSuiteReceiveAccount) {
            if (canUseNonSuiteAccount) {
                selectNonSuiteAddress('');

                return;
            }

            methods.setValue('address', '', { shouldValidate: true });
            methods.setValue('extraField', '', { shouldValidate: true });
            setSelectedAccount(undefined);
            setHasSelectionInitialized(true);

            return;
        }

        if (!isNewAsset && persistedReceiveAccountKey) {
            const matchingAccount = suiteReceiveAccounts?.find(
                account => account.key === persistedReceiveAccountKey,
            );

            if (matchingAccount) {
                selectSuiteAccount(matchingAccount);

                return;
            }
        }

        const preferredReceiveAccountKey = persistedReceiveAccountKey ?? walletSelectedAccountKey;
        if (preferredReceiveAccountKey) {
            const preferredSuiteAccount = suiteReceiveAccounts?.find(
                account => account.key === preferredReceiveAccountKey,
            );

            if (preferredSuiteAccount) {
                selectSuiteAccount(preferredSuiteAccount);

                return;
            }
        }

        const sendAccount =
            type === 'exchange'
                ? accounts.find(account => account.key === sendAccountKey)
                : undefined;

        const matchingAccount = suiteReceiveAccounts?.find(
            account => sendAccount?.symbol !== account.symbol || account.key === sendAccount.key,
        );

        if (matchingAccount) {
            selectSuiteAccount(matchingAccount);

            return;
        }

        if (canUseNonSuiteAccount) {
            selectNonSuiteAddress('');

            return;
        }

        methods.setValue('address', '', { shouldValidate: true });
        methods.setValue('extraField', '', { shouldValidate: true });
        setSelectedAccount(undefined);
        setHasSelectionInitialized(true);
    }, [
        cryptoId,
        type,
        symbol,
        accounts,
        sendAccountKey,
        suiteReceiveAccounts,
        persistedReceiveAccountKey,
        persistedReceiveAddress,
        persistedExtraField,
        walletSelectedAccountKey,
        selectSuiteAccount,
        selectNonSuiteAddress,
        canUseNonSuiteAccount,
        hasSuiteReceiveAccount,
        hasSelectionInitialized,
        methods,
        addressValidator,
    ]);

    const receiveAddressValue = useWatch({ control: methods.control, name: 'address' });
    const extraFieldValue = useWatch({ control: methods.control, name: 'extraField' });

    const addressDictionary = useAccountAddressDictionary(receiveAccount ?? undefined);
    const accountAddress = receiveAddressValue ? addressDictionary[receiveAddressValue] : undefined;

    const receiveAddress = useMemo(() => {
        if (!receiveAddressValue) return undefined;
        if (receiveAddressValue.trim() === '') return undefined;
        if (methods.formState.errors.address) return undefined;

        return receiveAddressValue;
    }, [receiveAddressValue, methods.formState.errors.address]);

    const extraField = useMemo(() => {
        if (!extraFieldValue) return undefined;
        if (extraFieldValue.trim() === '') return undefined;
        if (methods.formState.errors.extraField) return undefined;

        return extraFieldValue;
    }, [extraFieldValue, methods.formState.errors.extraField]);

    useEffect(() => {
        if (type === 'exchange') {
            dispatch(tradingExchangeActions.setReceiveAddress(receiveAddress));
            dispatch(tradingExchangeActions.setReceiveAccountKey(receiveAccount?.key));
        }

        if (type === 'buy') {
            dispatch(tradingBuyActions.setReceiveAddress(receiveAddress));
            dispatch(tradingBuyActions.setExtraField(extraField));
            dispatch(tradingBuyActions.setReceiveAccountKey(receiveAccount?.key));
        }
    }, [receiveAddress, extraField, receiveAccount, type, dispatch]);

    const { formState } = methods;

    const form: UseFormReturn<TradingVerifyFormProps> = {
        ...methods,
        // The spread copies react-hook-form's ref object, whose `formState` is replaced by a
        // new proxy on every update. Naming it puts a moving dependency in the compiler's guard,
        // so callers reading `form.formState.errors` see current validation state rather than
        // whatever the first render held.
        formState,
    };

    return {
        form,
        suiteReceiveAccounts,
        selectedAccount: receiveAccount,
        accountAddress,
        isMenuOpen,
        onChangeAccount,
        receiveAddress,
        extraField,
        canAddSuiteAccount,
        canUseNonSuiteAccount,
        selectNonSuiteAddress,
    };
};
