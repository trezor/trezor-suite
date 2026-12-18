import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type TextInputInstance } from 'react-native';

import { useFilteredUtxos } from '@suite-common/transaction-search';
import { fetchUtxoTransactionsForAccountThunk } from '@suite-common/wallet-core';
import { isSameUtxo } from '@suite-common/wallet-utils';
import { SearchInput, SearchInputWithCancel, Text, VStack } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';
import { Screen } from '@suite-native/navigation';
import { type Utxo } from '@trezor/blockchain-link-types';
import { useServices } from '@trezor/dependency-injection';
import { type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import { type CoinControlPickerProps } from '@trezor/network-module-suite-native-types';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { CoinControlPickerFooter } from './CoinControlPickerFooter';
import { CoinControlPickerHeader } from './CoinControlPickerHeader';
import { UtxoList } from './UtxoList';

export const CoinControlPicker = ({
    networkSymbol,
    accountKey,
    deviceStaticSessionId,
    utxos,
    selectedUtxos,
    amount,
    onSubmit,
    onClear,
}: CoinControlPickerProps<BitcoinNetworkSymbol>) => {
    const { dispatch } = useServices(injectDispatch);

    const { translate } = useTranslate();

    const searchInputRef = useRef<TextInputInstance>(null);

    const [searchQuery, setSearchQuery] = useState<string>('');

    const [tempSelectedUtxos, setTempSelectedUtxos] = useState<Utxo[]>(selectedUtxos);

    const filteredUtxos = useFilteredUtxos(utxos, searchQuery);

    // we need to fetch all transactions for the account to have the additional UTXOs data available
    useEffect(() => {
        const promise = dispatch(
            fetchUtxoTransactionsForAccountThunk({
                accountKey,
            }),
        );

        return () => {
            promise.abort();
        };
    }, [accountKey, dispatch]);

    const handleUtxoSelect = (utxo: Utxo) => {
        const exists = tempSelectedUtxos.some(selected => isSameUtxo(selected, utxo));
        if (exists) {
            setTempSelectedUtxos(
                tempSelectedUtxos.filter(
                    selected => !(isSameUtxo(selected, utxo) ? selected : null),
                ),
            );
        } else {
            setTempSelectedUtxos([...tempSelectedUtxos, utxo]);
        }
    };

    const totalTempSelectedUtxos = useMemo(
        () =>
            tempSelectedUtxos
                .reduce((total, utxo) => BigNumber(utxo.amount).plus(total), BigNumber(0))
                .toString(),
        [tempSelectedUtxos],
    );

    const onSelectionSubmit = () => {
        onSubmit(
            utxos.filter(utxo => tempSelectedUtxos.some(tempUtxo => isSameUtxo(utxo, tempUtxo))),
        );
        setTempSelectedUtxos([]);
    };

    const onSearchChange = useCallback((query: string) => {
        setSearchQuery(query);
    }, []);

    return (
        <Screen
            isScrollable={false}
            header={
                <CoinControlPickerHeader
                    hasSelection={selectedUtxos.length > 0}
                    onClear={onClear}
                />
            }
            footer={
                <CoinControlPickerFooter
                    amount={amount}
                    onSubmit={onSelectionSubmit}
                    selectedTotal={totalTempSelectedUtxos}
                    symbol={networkSymbol}
                />
            }
            noBottomPadding
        >
            <VStack flex={1} spacing="sp24">
                <SearchInputWithCancel
                    onChange={onSearchChange}
                    placeholder={translate('moduleSend.coinControl.search.placeholder')}
                    SearchComponent={SearchInput}
                    value={searchQuery}
                    searchRef={searchInputRef}
                />

                {filteredUtxos.length > 0 ? (
                    <UtxoList
                        deviceStaticSessionId={deviceStaticSessionId}
                        utxos={filteredUtxos}
                        selectedUtxos={tempSelectedUtxos}
                        onUtxoToggle={handleUtxoSelect}
                        accountKey={accountKey}
                        symbol={networkSymbol}
                    />
                ) : (
                    <VStack alignContent="center" spacing="sp8" justifyContent="center" flex={1}>
                        <VStack alignItems="center" spacing="sp12" justifyContent="center">
                            <Text>{translate('moduleSend.coinControl.search.noCoins')}</Text>
                            <Text variant="body-sm">
                                {translate('moduleSend.coinControl.search.message')}
                            </Text>
                        </VStack>
                    </VStack>
                )}
            </VStack>
        </Screen>
    );
};
