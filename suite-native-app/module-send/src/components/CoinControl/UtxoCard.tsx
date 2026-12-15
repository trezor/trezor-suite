import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { convertCryptoToFiatAmount, useFormatters } from '@suite-common/formatters';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type FiatRatesRootState,
    type TransactionsRootState,
    selectBaseCurrency,
    selectFiatRatesByFiatRateKey,
    selectTransactionBlockTimeById,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import {
    Card,
    CheckBox,
    Divider,
    HStack,
    PressableOpacity,
    Text,
    TextButton,
    VStack,
} from '@suite-native/atoms';
import { BaseCurrencyAmountFormatter, ExactCryptoAmountFormatter } from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
    type TransactionDetailStackParamList,
    TransactionDetailStackRoutes,
} from '@suite-native/navigation';
import { type Utxo } from '@trezor/blockchain-link-types';
import type { StaticSessionId } from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { UtxoCoinControlLabel } from './UtxoCoinControlLabel';

const cardStyle = prepareNativeStyle(utils => ({
    borderWidth: utils.borders.widths.large,
}));

export type Props = {
    deviceKey: DeviceKey | undefined;
    utxo: Utxo;
    deviceStaticSessionId: StaticSessionId;
    onToggle: (utxo: Utxo) => void;
    accountKey: AccountKey;
    symbol: NetworkSymbol;
    isSelected?: boolean;
};

type TransactionDetailNavigation = StackToStackCompositeNavigationProps<
    RootStackParamList,
    TransactionDetailStackRoutes.TransactionDetail,
    TransactionDetailStackParamList
>;

export const UtxoCard = ({
    deviceKey,
    utxo,
    onToggle,
    deviceStaticSessionId,
    accountKey,
    symbol,
    isSelected = false,
}: Props) => {
    const { DateFormatter } = useFormatters();
    const { applyStyle } = useNativeStyles();
    const navigation = useNavigation<TransactionDetailNavigation>();

    const transactionBlockTime = useSelector((state: TransactionsRootState) =>
        selectTransactionBlockTimeById(state, accountKey, utxo.txid),
    );

    const fiatCurrencyCode = useSelector(selectBaseCurrency);
    const fiatRateKey = getFiatRateKey(symbol, fiatCurrencyCode);

    const currentRates = useSelector((state: FiatRatesRootState) =>
        selectFiatRatesByFiatRateKey(state, fiatRateKey),
    );

    const handleShowDetails = () => {
        navigation.push(RootStackRoutes.TransactionDetailStack, {
            screen: TransactionDetailStackRoutes.TransactionDetail,
            params: {
                txid: utxo.txid,
                accountKey,
            },
        });
    };

    const fiatAmount = convertCryptoToFiatAmount({
        amount: utxo.amount,
        symbol,
        rate: currentRates?.rate,
    });

    const handleToggle = useCallback(() => {
        onToggle(utxo);
    }, [onToggle, utxo]);

    return (
        <Card
            noPadding
            borderColor={isSelected ? 'elementFillFieldSelected' : 'transparent'}
            style={applyStyle(cardStyle)}
        >
            <VStack spacing="sp12">
                <PressableOpacity onPress={handleToggle}>
                    <HStack
                        paddingTop="sp16"
                        paddingHorizontal="sp12"
                        justifyContent="space-between"
                        alignItems="center"
                    >
                        <VStack flex={1}>
                            <HStack alignItems="center">
                                <ExactCryptoAmountFormatter
                                    color="contentPrimary"
                                    variant="body-md-strong"
                                    value={utxo.amount}
                                    isBalance={false}
                                    symbol={symbol}
                                    // In the send form, users must always see real values, even when privacy mode is enabled.
                                    discreetMode="disabled"
                                />
                                {fiatAmount && (
                                    <>
                                        <Text color="contentSecondary">≈</Text>
                                        <BaseCurrencyAmountFormatter
                                            color="contentSecondary"
                                            symbol={symbol}
                                            value={fiatAmount}
                                            // In the send form, users must always see real values, even when privacy mode is enabled.
                                            discreetMode="disabled"
                                        />
                                    </>
                                )}
                            </HStack>

                            <UtxoCoinControlLabel
                                deviceKey={deviceKey}
                                address={utxo.address}
                                txId={utxo.txid}
                                outputIndex={`${utxo.vout}`}
                                deviceStaticSessionId={deviceStaticSessionId}
                            />
                        </VStack>
                        <CheckBox isChecked={isSelected} onChange={handleToggle} />
                    </HStack>
                </PressableOpacity>
                <Divider />
                <HStack
                    justifyContent="space-between"
                    paddingBottom="sp12"
                    paddingHorizontal="sp12"
                >
                    {transactionBlockTime && (
                        <Text color="contentSecondary" variant="body-sm">
                            <DateFormatter value={transactionBlockTime} />
                        </Text>
                    )}
                    <TextButton
                        intent="neutral"
                        priority="primary"
                        onPress={handleShowDetails}
                        size="small"
                    >
                        <Translation id="moduleSend.coinControl.utxos.showDetails" />
                    </TextButton>
                </HStack>
            </VStack>
        </Card>
    );
};
