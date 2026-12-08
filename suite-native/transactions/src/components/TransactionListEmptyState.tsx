import { ListItemSkeleton, VStack } from '@suite-native/atoms';

import { TransactionsEmptyState } from './TransactionsEmptyState';

type TransactionListEmptyStateProps = {
    isLoading: boolean;
    isDeferred: boolean;
    isRecentWindowEmpty: boolean;
};

export const TransactionListEmptyState = ({
    isLoading,
    isDeferred,
    isRecentWindowEmpty,
}: TransactionListEmptyStateProps) => {
    if (isLoading) {
        return (
            <VStack spacing="sp8">
                <ListItemSkeleton />
                <ListItemSkeleton />
                <ListItemSkeleton />
            </VStack>
        );
    }

    if (isDeferred) {
        return null;
    }

    return <TransactionsEmptyState isRecentWindowEmpty={isRecentWindowEmpty} />;
};
