import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import type { DeviceRootState } from '@suite-common/device';
import { type TokenDefinitionsRootState } from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type AccountsRootState,
    type TransactionsRootState,
    selectAccountFormattedBalance,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { type Control, type FieldValues, type Path, useWatch } from '@suite-native/forms';
import { selectAccountTokenBalance } from '@suite-native/tokens';
import { type ExchangeFormValues } from '@suite-native/trading-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

type UseSendAccountAssetBalanceParams<TFieldValues extends FieldValues, TTransformedValues> = {
    control: Control<TFieldValues, object, TTransformedValues>;
    setBalance: (balance: string | undefined) => unknown;
    setSendNetworkSymbol: (networkSymbol: NetworkSymbol | undefined) => unknown;
    setSendAssetSymbol: (symbol: string | undefined) => unknown;
    setContractAddress: (contractAddress: TokenAddress | undefined) => unknown;
    setAccountKey: (accountKey: AccountKey | undefined) => void;
};

export const useSendAccountAssetBalance = <
    TFieldValues extends FieldValues,
    TTransformedValues = TFieldValues,
>({
    control,
    setBalance,
    setSendNetworkSymbol,
    setSendAssetSymbol,
    setContractAddress,
    setAccountKey,
}: UseSendAccountAssetBalanceParams<TFieldValues, TTransformedValues>) => {
    const [sendAccount, sendAsset] = useWatch({
        control,
        name: ['sendAccount', 'sendAsset'] as Path<TFieldValues>[],
    }) as unknown as [ExchangeFormValues['sendAccount'], ExchangeFormValues['sendAsset']];
    const accountKey = sendAccount?.key;

    const balance = useSelector(
        (
            state: AccountsRootState &
                DeviceRootState &
                TokenDefinitionsRootState &
                TransactionsRootState,
        ) => {
            if (!accountKey || !sendAsset) {
                return undefined;
            }

            const tokenAddress = sendAsset?.contractAddress;

            return tokenAddress
                ? selectAccountTokenBalance(state, accountKey, tokenAddress)
                : selectAccountFormattedBalance(state, accountKey);
        },
    );

    useEffect(() => {
        setBalance(balance === null ? undefined : balance);
    }, [setBalance, balance]);

    useEffect(() => {
        setSendNetworkSymbol(sendAccount?.symbol);
        setSendAssetSymbol(sendAsset?.symbol);
        setContractAddress(sendAsset?.contractAddress);
        setAccountKey(accountKey);
    }, [
        setSendNetworkSymbol,
        setSendAssetSymbol,
        setContractAddress,
        setAccountKey,
        sendAsset?.contractAddress,
        sendAsset?.symbol,
        sendAccount?.symbol,
        accountKey,
    ]);
};
