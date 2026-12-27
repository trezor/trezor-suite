import styled from 'styled-components';

import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { Paragraph, Row, Text, TextButton } from '@trezor/components';
import { zIndices } from '@trezor/theme';

import { GlobalSearchResultRow } from './GlobalSearchResultRow';
import { type SearchGroup, type SearchGroupId, type SearchResult } from './globalSearchTypes';

const GROUP_HEADINGS: Record<SearchGroupId, TranslationKey> = {
    recent: 'TR_NS_SEARCH_RECENT',
    assets: 'TR_NS_SEARCH_ASSETS',
    accounts: 'TR_NS_SEARCH_ACCOUNTS',
    pages: 'TR_NS_SEARCH_PAGES',
    actions: 'TR_NS_SEARCH_ACTIONS',
    hints: 'TR_NS_SEARCH_TRY',
};

// Opens over the page, 8px under the field, and scrolls inside itself when the list is long.
const Popover = styled.div`
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    right: 0;
    z-index: ${zIndices.popover};
    max-height: 520px;
    overflow: hidden auto;
    padding: 8px;
    border-radius: 16px;
    border: 1px solid ${({ theme }) => theme.surfaceBorderModeless};
    background: ${({ theme }) => theme.surfaceFillModeless};
    box-shadow: ${({ theme }) => theme.surfaceShadowModeless};
`;

export const getSearchOptionId = (index: number) => `north-star-search-option-${index}`;

type GlobalSearchResultsProps = {
    listId: string;
    groups: readonly SearchGroup[];
    query: string;
    selectedIndex: number;
    onSelect: (result: SearchResult) => void;
    onHover: (index: number) => void;
    onClearRecent: () => void;
};

export const GlobalSearchResults = ({
    listId,
    groups,
    query,
    selectedIndex,
    onSelect,
    onHover,
    onClearRecent,
}: GlobalSearchResultsProps) => {
    const { translationString } = useTranslation();

    // Results are numbered across groups, the way the arrow keys walk through them.
    const firstIndexes = groups.map((_, groupIndex) =>
        groups.slice(0, groupIndex).reduce((count, { results }) => count + results.length, 0),
    );

    return (
        <Popover
            id={listId}
            role="listbox"
            aria-label={translationString('TR_NS_SEARCH_RESULTS')}
            data-testid="@north-star/search-results"
        >
            {groups.length === 0 && (
                <Paragraph
                    typographyStyle="body-md"
                    color="contentSecondary"
                    padding={{ vertical: 16, horizontal: 12 }}
                >
                    <Translation id="TR_NS_SEARCH_NOTHING_FOUND" values={{ query }} />
                </Paragraph>
            )}
            {groups.map(({ id, results }, groupIndex) => (
                <div key={id} role="group" aria-label={translationString(GROUP_HEADINGS[id])}>
                    <Row
                        justifyContent="space-between"
                        padding={{ top: 8, bottom: 4, horizontal: 12 }}
                    >
                        <Text typographyStyle="body-sm" color="contentTertiary">
                            <Translation id={GROUP_HEADINGS[id]} />
                        </Text>
                        {id === 'recent' && (
                            <TextButton
                                size="small"
                                onClick={onClearRecent}
                                data-testid="@north-star/search-results/clear-recent"
                            >
                                <Translation id="TR_NS_SEARCH_CLEAR" />
                            </TextButton>
                        )}
                    </Row>
                    {results.map((result, resultIndex) => {
                        const index = (firstIndexes[groupIndex] ?? 0) + resultIndex;

                        return (
                            <GlobalSearchResultRow
                                key={result.id}
                                result={result}
                                optionId={getSearchOptionId(index)}
                                isSelected={index === selectedIndex}
                                onClick={() => onSelect(result)}
                                onPointerMove={() => onHover(index)}
                            />
                        );
                    })}
                </div>
            ))}
        </Popover>
    );
};
