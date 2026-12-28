import { type KeyboardEvent, useEffect, useRef, useState } from 'react';

import styled from 'styled-components';

import { useTranslation } from '@suite/intl';
import { Icon, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { isMacOs } from '@trezor/env-utils';
import { MagnifyingGlassIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { typography } from '@trezor/theme';

import { GlobalSearchResults, getSearchOptionId } from './GlobalSearchResults';
import { type SearchResult } from './globalSearchTypes';
import { isAddressLikeQuery, moveSearchSelection } from './globalSearchUtils';
import { useGlobalSearchGroups } from './useGlobalSearchGroups';
import { useOpenSearchResult } from './useOpenSearchResult';
import { northStarActions } from '../state/northStarSlice';

const LIST_ID = 'north-star-search-results';

const Container = styled.div`
    position: relative;
    flex: 0 1 520px;
    min-width: 0;
`;

const Field = styled.label`
    display: flex;
    align-items: center;
    gap: 8px;
    height: 40px;
    padding: 0 12px;
    border-radius: 20px;
    border: 1px solid ${({ theme }) => theme.surfaceBorderSunken};
    background: ${({ theme }) => theme.surfaceFillPage};
    cursor: text;

    &:focus-within {
        border-color: ${({ theme }) => theme.elementBorderFieldFocused};
    }
`;

const Input = styled.input`
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: ${({ theme }) => theme.contentPrimary};
    ${typography['body-md']}

    &::placeholder {
        color: ${({ theme }) => theme.contentTertiary};
    }
`;

/**
 * Jumps to an asset, an account, a page or an action by typing. Everything is matched on the
 * device: the text is never sent or logged, and recent searches live in memory only.
 */
export const GlobalSearch = () => {
    const [query, setQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const { translationString } = useTranslation();
    const { dispatch } = useServices(injectDispatch);
    const groups = useGlobalSearchGroups(query, isOpen);
    const openSearchResult = useOpenSearchResult();

    const results = groups.flatMap(group => group.results);

    const close = () => {
        setIsOpen(false);
        setQuery('');
        setSelectedIndex(0);
    };

    // A click anywhere else closes the results and clears the field.
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const handlePointerDown = (event: PointerEvent) => {
            if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
                setIsOpen(false);
                setQuery('');
                setSelectedIndex(0);
            }
        };

        document.addEventListener('pointerdown', handlePointerDown);

        return () => document.removeEventListener('pointerdown', handlePointerDown);
    }, [isOpen]);

    const changeQuery = (nextQuery: string) => {
        setQuery(nextQuery);
        // The first result is preselected.
        setSelectedIndex(0);
        setIsOpen(true);
    };

    const select = (result: SearchResult) => {
        // A recent search and an example command both only fill the field: what they lead to is
        // then listed for the user to choose.
        if (result.kind === 'recent' || result.kind === 'hint') {
            changeQuery(result.query);
            inputRef.current?.focus();

            return;
        }

        // An address says where the user's money is, so it is never kept, not even in memory.
        if (!isAddressLikeQuery(query)) {
            dispatch(northStarActions.addRecentSearch(query));
        }

        close();
        inputRef.current?.blur();
        openSearchResult(result);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp':
                event.preventDefault();
                setIsOpen(true);
                setSelectedIndex(
                    moveSearchSelection(
                        selectedIndex,
                        event.key === 'ArrowDown' ? 1 : -1,
                        results.length,
                    ),
                );
                break;
            case 'Enter': {
                const selected = results[selectedIndex];

                if (isOpen && selected !== undefined) {
                    event.preventDefault();
                    select(selected);
                }
                break;
            }
            case 'Escape':
                // The search takes this Esc for itself: nothing behind it should close as well.
                event.preventDefault();
                event.stopPropagation();
                close();
                inputRef.current?.blur();
                break;
            default:
        }
    };

    const hasSelection = isOpen && results[selectedIndex] !== undefined;

    return (
        <Container ref={containerRef} data-testid="@north-star/search">
            <Field>
                <Icon as={MagnifyingGlassIcon} size={20} intent="neutral" priority="secondary" />
                <Input
                    ref={inputRef}
                    type="text"
                    role="combobox"
                    aria-expanded={isOpen}
                    aria-controls={LIST_ID}
                    aria-autocomplete="list"
                    aria-activedescendant={
                        hasSelection ? getSearchOptionId(selectedIndex) : undefined
                    }
                    aria-label={translationString('TR_NS_SEARCH_PLACEHOLDER')}
                    placeholder={translationString('TR_NS_SEARCH_PLACEHOLDER')}
                    autoComplete="off"
                    spellCheck={false}
                    value={query}
                    onChange={event => changeQuery(event.target.value)}
                    onFocus={() => setIsOpen(true)}
                    onKeyDown={handleKeyDown}
                    data-testid="@north-star/search-input"
                />
                <Text typographyStyle="body-sm" color="contentTertiary" textWrap="nowrap">
                    {isMacOs() ? '⌘K' : 'Ctrl K'}
                </Text>
            </Field>
            {isOpen && (
                <GlobalSearchResults
                    listId={LIST_ID}
                    groups={groups}
                    query={query}
                    selectedIndex={selectedIndex}
                    onSelect={select}
                    onHover={setSelectedIndex}
                    onClearRecent={() => dispatch(northStarActions.clearRecentSearches())}
                />
            )}
        </Container>
    );
};
