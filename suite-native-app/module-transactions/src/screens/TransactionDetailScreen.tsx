import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { TokenMetadataProvider } from '@suite-common/token';
import {
    type AccountsRootState,
    createTargets,
    selectAccountByKey,
} from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Button, HStack, VStack } from '@suite-native/atoms';
import { useInAppRating } from '@suite-native/in-app-rating';
import { Translation } from '@suite-native/intl';
import {
    Screen,
    ScreenHeader,
    type StackProps,
    type TransactionDetailStackParamList,
    type TransactionDetailStackRoutes,
    useOnNavigationRemove,
} from '@suite-native/navigation';
import { useTransactionDetails } from '@suite-native/transaction-management';
import {
    InstantStakeBanner,
    getUnstakeTxAmount,
    transactionsToTokenMetadataSources,
    useFetchMissingTransactionFiatRates,
} from '@suite-native/transactions';
import { useServices } from '@trezor/dependency-injection';

import { CancelEvmTransactionButton } from '../components/CancelEvmTransactionButton';
import { TransactionDetailData } from '../components/TransactionDetailData';
import { TransactionDetailHeader } from '../components/TransactionDetailHeader';
import { TransactionDetailTitle } from '../components/TransactionDetailTitle';
import { useLeaveExpiredTransaction } from '../hooks/useLeaveExpiredTransaction';

export const TransactionDetailScreen = ({
    route,
}: StackProps<TransactionDetailStackParamList, TransactionDetailStackRoutes.TransactionDetail>) => {
    const { askForRating } = useInAppRating();
    const { analytics } = useServices(injectNativeAnalytics);
    const { txid, accountKey, tokenContract, closeActionType = 'back', source } = route.params;

    const { transaction, isPending, tokenTransfer, openInBlockchain } = useTransactionDetails({
        accountKey,
        txid,
        tokenContract,
    });

    const hasExpired = useLeaveExpiredTransaction({ transaction });

    // A payment that never landed is no moment to ask for a rating.
    useOnNavigationRemove({
        isEnabled: source === 'send' && !hasExpired,
        onRemoveAttempt: askForRating,
    });

    useFetchMissingTransactionFiatRates({ accountKeys: [accountKey], isEnabled: !!transaction });
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    useEffect(() => {
        if (transaction) {
            analytics.report({
                type: events.transactionDetailEvent.name,
                payload: {
                    assetSymbol: transaction.symbol,
                    tokenSymbol: tokenTransfer?.symbol,
                    tokenAddress: tokenTransfer?.contract,
                },
            });
        }
    }, [transaction, tokenTransfer, analytics]);

    if (!transaction) return null;

    const isUnstakeTransaction = getUnstakeTxAmount(transaction) !== undefined;

    const handleOpenBlockchain = () => {
        analytics.report({
            type: events.transactionDetailExploreInBlockchainEvent.name,
        });
        openInBlockchain();
    };

    const allOutputs = account !== null ? createTargets({ transaction, account }) : [];

    return (
        <TokenMetadataProvider sources={transactionsToTokenMetadataSources([transaction])}>
            <Screen
                header={
                    <ScreenHeader
                        closeActionType={closeActionType}
                        customContent={
                            <HStack spacing="sp8" alignItems="center" justifyContent="center">
                                <TransactionDetailTitle
                                    transaction={transaction}
                                    isPending={isPending}
                                    tokenTransfer={tokenTransfer}
                                />
                            </HStack>
                        }
                    />
                }
            >
                <VStack spacing="sp24">
                    <VStack spacing="sp24">
                        <TransactionDetailHeader
                            transaction={transaction}
                            tokenTransfer={tokenTransfer}
                            allOutputs={allOutputs}
                        />
                        {isUnstakeTransaction && (
                            <InstantStakeBanner accountKey={accountKey} transaction={transaction} />
                        )}
                        <TransactionDetailData
                            transaction={transaction}
                            accountKey={accountKey}
                            tokenTransfer={tokenTransfer}
                        />
                    </VStack>
                    <CancelEvmTransactionButton accountKey={accountKey} transaction={transaction} />
                    <Button
                        iconRight="arrowUpRight"
                        onPress={handleOpenBlockchain}
                        intent="neutral"
                        priority="secondary"
                    >
                        <Translation id="transactions.detail.exploreButton" />
                    </Button>
                </VStack>
            </Screen>
        </TokenMetadataProvider>
    );
};
