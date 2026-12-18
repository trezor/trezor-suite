import styled from 'styled-components';

import { type TranslationKey, useTranslation } from '@suite/intl';
import { Box, Text } from '@trezor/components';
import { zIndices } from '@trezor/theme';

import { GlobalSearchResultRow } from './GlobalSearchResultRow';
import {
    type GlobalSearchItem,
    type GlobalSearchResultGroup,
    type GlobalSearchSection,
} from './globalSearchTypes';

const Panel = styled.div`
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    right: 0;
    z-index: ${zIndices.popover};
    max-height: min(420px, calc(100dvh - 80px));
    padding: 8px;
    overflow-y: auto;
    border: 1px solid ${({ theme }) => theme.surfaceBorderModeless};
    border-radius: 16px;
    background: ${({ theme }) => theme.surfaceFillModeless};
    box-shadow: ${({ theme }) => theme.surfaceShadowModeless};
`;

const SECTION_TITLES: Record<GlobalSearchSection, TranslationKey> = {
    pages: 'TR_GLOBAL_SEARCH_SECTION_PAGES',
    actions: 'TR_GLOBAL_SEARCH_SECTION_ACTIONS',
    assets: 'TR_GLOBAL_SEARCH_SECTION_ASSETS',
    accounts: 'TR_GLOBAL_SEARCH_SECTION_ACCOUNTS',
    settings: 'TR_GLOBAL_SEARCH_SECTION_SETTINGS',
    transactions: 'TR_GLOBAL_SEARCH_SECTION_TRANSACTIONS',
};

type GlobalSearchResultsProps = {
    groups: readonly GlobalSearchResultGroup[];
    query: string;
    activeItemId?: string;
    onSelect: (item: GlobalSearchItem) => void;
    onHover: (item: GlobalSearchItem) => void;
};

export const GlobalSearchResults = ({
    groups,
    query,
    activeItemId,
    onSelect,
    onHover,
}: GlobalSearchResultsProps) => {
    const { translationString } = useTranslation();

    return (
        <Panel
            id="global-search-results"
            role="listbox"
            // The input keeps the focus while the list is clicked or scrolled, so the arrow keys
            // and typing go on working, and the list closes only when the focus moves elsewhere.
            onMouseDown={event => event.preventDefault()}
            data-testid="@global-search/results"
        >
            {groups.length === 0 && (
                <Box padding={{ vertical: 16, horizontal: 8 }}>
                    <Text typographyStyle="body-sm" priority="secondary">
                        {translationString('TR_GLOBAL_SEARCH_NO_RESULTS', { query: query.trim() })}
                    </Text>
                </Box>
            )}
            {groups.map(group => (
                <div key={group.section} role="group">
                    <Box padding={{ top: 8, bottom: 4, horizontal: 8 }}>
                        <Text typographyStyle="body-xs" priority="secondary">
                            {translationString(SECTION_TITLES[group.section])}
                        </Text>
                    </Box>
                    {group.items.map(item => (
                        <GlobalSearchResultRow
                            key={item.id}
                            item={item}
                            isActive={item.id === activeItemId}
                            onSelect={onSelect}
                            onHover={onHover}
                        />
                    ))}
                </div>
            ))}
        </Panel>
    );
};
