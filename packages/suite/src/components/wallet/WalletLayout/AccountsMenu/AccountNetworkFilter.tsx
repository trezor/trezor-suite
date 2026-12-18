import { Translation, useTranslation } from '@suite/intl';
import { filterNetworksByName, getNetwork } from '@suite-common/wallet-config';
import { Checkbox, Column, Divider, Icon, Input, Row, Text } from '@trezor/components';
import { MagnifyingGlassIcon } from '@trezor/icons';
import { NetworkIcon } from '@trezor/product-components';

import { useAccountSearch } from '#src/hooks/suite/useAccountSearch';

import { useAvailableNetworkSymbols } from './useAvailableNetworkSymbols';

const VISIBLE_NETWORKS = 5;

type AccountNetworkFilterProps = {
    query: string;
    onQueryChange: (value: string) => void;
};

export const AccountNetworkFilter = ({ query, onQueryChange }: AccountNetworkFilterProps) => {
    const { translationString } = useTranslation();
    const { coinFilter, toggleCoinFilter } = useAccountSearch();
    const symbols = useAvailableNetworkSymbols();
    if (symbols.length < 2) return null;

    const showSearch = symbols.length > VISIBLE_NETWORKS;
    const networks = symbols.map(symbol => getNetwork(symbol));
    const matches = showSearch ? filterNetworksByName(networks, query) : networks;
    const selected = new Set(coinFilter);

    return (
        <Column gap={8} minHeight={0}>
            <Divider margin={0} />
            <Row justifyContent="space-between">
                <Text typographyStyle="body-sm-strong" priority="secondary">
                    <Translation id="TR_COINS" />
                </Text>
                {selected.size > 0 && (
                    <Text typographyStyle="body-sm" priority="secondary">
                        <Translation id="TR_SELECTED" values={{ amount: selected.size }} />
                    </Text>
                )}
            </Row>
            {showSearch && (
                <Input
                    value={query}
                    size="small"
                    placeholder={translationString('TR_SEARCH_NETWORK')}
                    aria-label={translationString('TR_SEARCH_NETWORK')}
                    onChange={event => onQueryChange(event.target.value)}
                    showClearButton
                    onClear={() => onQueryChange('')}
                    leftContent={<Icon as={MagnifyingGlassIcon} size={16} priority="secondary" />}
                    data-testid="@account-menu/network-search"
                />
            )}
            <Column
                height={showSearch ? 156 : undefined}
                minHeight={0}
                overflow="auto"
                data-testid="@account-menu/network-list"
            >
                <Column gap={8} padding={2} flex="none">
                    {matches.length === 0 && (
                        <Text typographyStyle="body-sm" priority="secondary">
                            <Translation id="TR_NO_NETWORKS_FOUND" />
                        </Text>
                    )}
                    {matches.map(({ symbol, name }) => (
                        <Checkbox
                            key={symbol}
                            labelAlignment="start"
                            verticalAlignment="center"
                            isChecked={selected.has(symbol)}
                            onChange={() => toggleCoinFilter(symbol)}
                            data-testid={`@account-menu/filter/${symbol}`}
                        >
                            <Row gap={8}>
                                <NetworkIcon networkSymbol={symbol} size={20} />
                                <Text typographyStyle="body-sm" ellipsisLineCount={1}>
                                    {name}
                                </Text>
                            </Row>
                        </Checkbox>
                    ))}
                </Column>
            </Column>
        </Column>
    );
};
