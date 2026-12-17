import { Translation } from '@suite/intl';
import { Column, Divider, Grid, Icon, Paragraph, Text } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';

import { type TransactionFilterKind } from '#src/utils/wallet/transactionFilters';

import { getTransactionFilterKindIcon } from './TransactionFilterIcon';
import { TransactionSearchPanelRow } from './TransactionSearchPanelRow';
import { TRANSACTION_FILTER_KIND_LABELS } from './transactionFilterOptions';

type TransactionSearchKindsProps = {
    kinds: readonly TransactionFilterKind[];
    activeIndex: number;
    onActiveIndexChange: (index: number) => void;
    onKindSelect: (kind: TransactionFilterKind) => void;
};

/** What the search bar offers before anything is typed: the filters, and how to search. */
export const TransactionSearchKinds = ({
    kinds,
    activeIndex,
    onActiveIndexChange,
    onKindSelect,
}: TransactionSearchKindsProps) => (
    <Column gap={4}>
        <Text
            typographyStyle="body-xs"
            intent="neutral"
            priority="secondary"
            padding={{ horizontal: 12 }}
        >
            <Translation id="TR_TX_SEARCH_FILTER_BY" />
        </Text>
        <Grid columns={2} columnGap={8}>
            {kinds.map((kind, index) => (
                <TransactionSearchPanelRow
                    key={kind}
                    isActive={index === activeIndex}
                    onMouseEnter={() => onActiveIndexChange(index)}
                    onClick={() => onKindSelect(kind)}
                    leading={
                        <Icon
                            as={getTransactionFilterKindIcon(kind)}
                            size={16}
                            intent="neutral"
                            priority="secondary"
                        />
                    }
                    trailing={
                        <Icon as={CaretRightIcon} size={16} intent="neutral" priority="secondary" />
                    }
                    data-testid={`@wallet/accounts/search/kind/${kind}`}
                >
                    <Translation id={TRANSACTION_FILTER_KIND_LABELS[kind]} />
                </TransactionSearchPanelRow>
            ))}
        </Grid>
        <Divider margin={{ vertical: 8 }} />
        <Paragraph
            typographyStyle="body-xs"
            intent="neutral"
            priority="secondary"
            padding={{ horizontal: 12 }}
        >
            <Translation
                id="TR_TRANSACTIONS_SEARCH_PRO_TIP"
                values={{
                    span: chunks => (
                        <Text as="code" isHighlighted>
                            {chunks}
                        </Text>
                    ),
                }}
            />
        </Paragraph>
    </Column>
);
