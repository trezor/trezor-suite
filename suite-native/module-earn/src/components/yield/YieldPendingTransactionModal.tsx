import { type ReactNode, useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useFormatters } from '@suite-common/formatters';
import { TokenMetadataProvider, useTokenMetadataSources } from '@suite-common/token';
import { type TokenAddress } from '@suite-common/tokens';
import {
    BottomSheetModal,
    type BottomSheetModalRef,
    Box,
    Card,
    CircularSpinner,
    HStack,
    IconButton,
    Text,
    VStack,
} from '@suite-native/atoms';
import { useCopyToClipboard } from '@suite-native/clipboard';
import {
    CryptoToFiatAmountFormatter,
    ExactCryptoAmountFormatter,
    TransactionIdFormatter,
} from '@suite-native/formatters';
import { Icon, NetworkIcon } from '@suite-native/icons';
import { Translation, type TxKeyPath, useTranslate } from '@suite-native/intl';
import { TokenIcon, TokenSymbol } from '@suite-native/tokens';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { YieldPendingTransactionModalBackdrop } from './YieldPendingTransactionModalBackdrop';
import { modalSnap } from './YieldPendingTransactionModalConstants';
import { YieldPendingTransactionModalHeader } from './YieldPendingTransactionModalHeader';
import { YieldPendingTransactionModalRow } from './YieldPendingTransactionModalRow';

type YieldPendingTransactionModalProps = {
    accountLabel: string;
    accountSymbol: NetworkSymbol;
    amount?: ReactNode;
    amountLabel?: ReactNode;
    amountTokenContract?: TokenAddress;
    withAmountSymbol?: boolean;
    fee?: string;
    isExploreDisabled?: boolean;
    onDismiss?: () => void;
    onExplorePress: () => void;
    ref: BottomSheetModalRef;
    submittedAt: Date;
    titleId: TxKeyPath;
    txid: string;
    vaultName?: string;
    vaultTokenContract?: TokenAddress;
};

const pendingIconStyle = prepareNativeStyle(utils => ({
    width: 56,
    height: 56,
    borderRadius: utils.borders.radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: utils.colors.surfaceFillRaised,
    ...utils.boxShadows.small,
}));

const valueStyle = prepareNativeStyle(() => ({
    minWidth: 0,
    flexShrink: 1,
}));

const roundNetworkIconStyle = prepareNativeStyle(utils => ({
    borderRadius: utils.borders.radii.round,
    overflow: 'hidden',
}));

export const YieldPendingTransactionModalContainer = ({ children }: { children?: ReactNode }) => (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {children}
    </View>
);

export const YieldPendingTransactionModal = ({
    accountLabel,
    accountSymbol,
    amount,
    amountLabel,
    amountTokenContract,
    withAmountSymbol = true,
    fee,
    isExploreDisabled,
    onDismiss,
    onExplorePress,
    ref,
    submittedAt,
    titleId,
    txid,
    vaultName,
    vaultTokenContract,
}: YieldPendingTransactionModalProps) => {
    const { applyStyle } = useNativeStyles();
    const { DateFormatter, TimeFormatter, DisplaySymbolFormatter } = useFormatters();
    // The modal renders in a portal outside the flow's metadata provider.
    const metadataSources = useTokenMetadataSources();
    const { translate } = useTranslate();
    const copyToClipboard = useCopyToClipboard();
    const snapPoints = useMemo(() => [modalSnap.collapsedHeight], []);

    const handleCopyTxid = useCallback(
        () =>
            copyToClipboard(
                txid,
                translate(
                    'transactions.TransactionDetailScreen.parametersSheet.transactionIdCopied',
                ),
            ),
        [copyToClipboard, translate, txid],
    );

    return (
        <BottomSheetModal
            ref={ref}
            onDismiss={onDismiss}
            bottomSheetCustomProps={{
                backdropComponent: YieldPendingTransactionModalBackdrop,
                enableDynamicSizing: true,
                enablePanDownToClose: false,
                handleComponent: () => <YieldPendingTransactionModalHeader titleId={titleId} />,
                index: modalSnap.expandedIndex,
                containerComponent: YieldPendingTransactionModalContainer,
                snapPoints,
            }}
        >
            <VStack spacing="sp16" paddingBottom="sp16">
                <Box alignItems="center">
                    <Box style={applyStyle(pendingIconStyle)}>
                        <CircularSpinner size={56} color="elementFillWarningBold" width={2} />
                        <Icon name="arrowUp" color="contentPrimary" size="large" />
                    </Box>
                </Box>

                <Card noPadding>
                    <YieldPendingTransactionModalRow
                        noBorder
                        label={<Translation id="moduleTrading.tradingConfirmationScreen.date" />}
                    >
                        <HStack spacing="sp2" alignItems="center">
                            <Text variant="body-sm" color="contentPrimary">
                                <DateFormatter value={submittedAt} />
                            </Text>
                            <Text variant="body-sm" color="contentPrimary">
                                ,
                            </Text>
                            <Text variant="body-sm" color="contentPrimary">
                                <TimeFormatter value={submittedAt} />
                            </Text>
                        </HStack>
                    </YieldPendingTransactionModalRow>

                    <YieldPendingTransactionModalRow
                        label={<Translation id="moduleTrading.exchangeTradePreviewCard.account" />}
                    >
                        <HStack spacing="sp8" alignItems="center">
                            <NetworkIcon symbol={accountSymbol} size={20} />
                            <Text variant="body-sm" color="contentPrimary">
                                {accountLabel}
                            </Text>
                        </HStack>
                    </YieldPendingTransactionModalRow>

                    {vaultName && (
                        <YieldPendingTransactionModalRow
                            label={<Translation id="moduleAccounts.accountDetail.yield.vault" />}
                        >
                            <HStack
                                spacing="sp4"
                                alignItems="center"
                                style={applyStyle(valueStyle)}
                            >
                                <TokenIcon
                                    networkSymbol={accountSymbol}
                                    contractAddress={vaultTokenContract}
                                    size="extraSmall"
                                    wrappedTokenIcon="network"
                                />
                                <Text
                                    variant="body-sm"
                                    color="contentPrimary"
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                    style={applyStyle(valueStyle)}
                                >
                                    {vaultName}
                                </Text>
                            </HStack>
                        </YieldPendingTransactionModalRow>
                    )}

                    {amount && amountLabel && (
                        <YieldPendingTransactionModalRow label={amountLabel}>
                            {withAmountSymbol ? (
                                <HStack
                                    spacing="sp4"
                                    alignItems="center"
                                    style={applyStyle(valueStyle)}
                                >
                                    <TokenIcon
                                        networkSymbol={accountSymbol}
                                        contractAddress={amountTokenContract}
                                        size="extraSmall"
                                    />
                                    <Text
                                        variant="body-sm"
                                        color="contentPrimary"
                                        numberOfLines={1}
                                        ellipsizeMode="tail"
                                        style={applyStyle(valueStyle)}
                                    >
                                        {amount}{' '}
                                        {amountTokenContract ? (
                                            <TokenMetadataProvider sources={metadataSources}>
                                                <TokenSymbol
                                                    networkSymbol={accountSymbol}
                                                    contractAddress={amountTokenContract}
                                                    variant="body-sm"
                                                    color="contentPrimary"
                                                />
                                            </TokenMetadataProvider>
                                        ) : (
                                            DisplaySymbolFormatter.format(accountSymbol)
                                        )}
                                    </Text>
                                </HStack>
                            ) : (
                                <HStack
                                    spacing="sp4"
                                    alignItems="center"
                                    style={applyStyle(valueStyle)}
                                >
                                    <Box style={applyStyle(roundNetworkIconStyle)}>
                                        <NetworkIcon symbol={accountSymbol} size={20} />
                                    </Box>
                                    <Text variant="body-sm" color="contentPrimary">
                                        {amount}
                                    </Text>
                                </HStack>
                            )}
                        </YieldPendingTransactionModalRow>
                    )}

                    <YieldPendingTransactionModalRow
                        label={
                            <Translation id="transactionManagement.fees.description.title.ethereum" />
                        }
                    >
                        {fee ? (
                            <VStack alignItems="flex-end" spacing="sp2">
                                <ExactCryptoAmountFormatter
                                    value={fee}
                                    symbol={accountSymbol}
                                    color="contentPrimary"
                                    isBalance={false}
                                    // The user must be able to review the transaction fee in crypto.
                                    discreetMode="disabled"
                                />
                                <CryptoToFiatAmountFormatter
                                    value={fee}
                                    symbol={accountSymbol}
                                    color="contentSecondary"
                                    // Show the fiat equivalent so the user can assess the transaction fee.
                                    discreetMode="disabled"
                                    textAlign="right"
                                />
                            </VStack>
                        ) : (
                            <Text variant="body-sm" color="contentPrimary">
                                <Translation id="earn.notAvailableShort" />
                            </Text>
                        )}
                    </YieldPendingTransactionModalRow>

                    <YieldPendingTransactionModalRow
                        label={
                            <Translation id="moduleTrading.tradingConfirmationScreen.transactionId" />
                        }
                    >
                        <HStack spacing="sp4" alignItems="center" style={applyStyle(valueStyle)}>
                            <TransactionIdFormatter
                                value={txid}
                                color="contentPrimary"
                                style={applyStyle(valueStyle)}
                            />
                            <IconButton
                                iconName="copy"
                                onPress={handleCopyTxid}
                                intent="neutral"
                                priority="secondary"
                                size="small"
                                accessibilityLabel={translate(
                                    'transactions.TransactionDetailScreen.parametersSheet.transactionId',
                                )}
                            />
                            <IconButton
                                iconName="arrowUpRight"
                                onPress={onExplorePress}
                                isDisabled={isExploreDisabled}
                                intent="neutral"
                                priority="secondary"
                                size="small"
                                accessibilityLabel={translate(
                                    'moduleTrading.tradingConfirmationScreen.exploreInBlockchain',
                                )}
                            />
                        </HStack>
                    </YieldPendingTransactionModalRow>
                </Card>
            </VStack>
        </BottomSheetModal>
    );
};
