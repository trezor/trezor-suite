import { type KeyboardEvent, useRef, useState } from 'react';
import { useStore } from 'react-redux';

import styled from 'styled-components';

import { useTranslation } from '@suite/intl';
import { KEYBOARD_CODE } from '@trezor/components';
import { useIsAssetFirstHome } from '@trezor/suite';

import { GlobalSearchField } from './GlobalSearchField';
import { GlobalSearchResults } from './GlobalSearchResults';
import { filterGlobalSearchItems } from './filterGlobalSearchItems';
import { type GlobalSearchItem } from './globalSearchTypes';
import {
    type GlobalSearchItemsState,
    buildGlobalSearchItems,
} from './searchItems/buildGlobalSearchItems';
import { useGlobalSearchShortcut } from './useGlobalSearchShortcut';
import { useOpenGlobalSearchItem } from './useOpenGlobalSearchItem';

const Container = styled.div`
    position: relative;
    width: 100%;
    -webkit-app-region: no-drag;
`;

export const GlobalSearch = () => {
    const store = useStore<GlobalSearchItemsState>();
    const { translationString } = useTranslation();
    const isAssetFirstHome = useIsAssetFirstHome();
    const openItem = useOpenGlobalSearchItem();

    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [items, setItems] = useState<GlobalSearchItem[]>([]);
    const [activeIndex, setActiveIndex] = useState(0);

    const inputRef = useRef<HTMLInputElement>(null);

    const groups = filterGlobalSearchItems(items, query);
    const visibleItems = groups.flatMap(group => group.items);
    const activeItem = visibleItems[activeIndex];

    // The store is read once per opening instead of on every change of it: the list is short-lived
    // and this keeps a closed search from costing anything.
    const open = () => {
        if (isOpen) return;

        setItems(
            buildGlobalSearchItems({
                state: store.getState(),
                translationString,
                isAssetFirstHome,
            }),
        );
        setActiveIndex(0);
        setIsOpen(true);
    };

    const close = () => {
        setIsOpen(false);
        setQuery('');
        setItems([]);
        inputRef.current?.blur();
    };

    const handleQueryChange = (newQuery: string) => {
        setQuery(newQuery);
        setActiveIndex(0);
        open();
    };

    const handleSelect = (item: GlobalSearchItem) => {
        close();
        openItem(item);
    };

    const handleHover = (item: GlobalSearchItem) =>
        setActiveIndex(visibleItems.findIndex(({ id }) => id === item.id));

    const stepActiveIndex = (step: 1 | -1) => {
        if (visibleItems.length === 0) return;

        setActiveIndex((activeIndex + step + visibleItems.length) % visibleItems.length);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        switch (event.code) {
            case KEYBOARD_CODE.ARROW_DOWN:
                event.preventDefault();
                stepActiveIndex(1);
                break;
            case KEYBOARD_CODE.ARROW_UP:
                event.preventDefault();
                stepActiveIndex(-1);
                break;
            case KEYBOARD_CODE.ENTER:
            case KEYBOARD_CODE.NUMPAD_ENTER:
                event.preventDefault();
                if (activeItem !== undefined) handleSelect(activeItem);
                break;
            case KEYBOARD_CODE.ESCAPE:
                event.preventDefault();
                close();
                break;
            default:
        }
    };

    useGlobalSearchShortcut(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
    });

    return (
        <Container>
            <GlobalSearchField
                inputRef={inputRef}
                query={query}
                isExpanded={isOpen}
                onQueryChange={handleQueryChange}
                onFocus={open}
                onBlur={close}
                onKeyDown={handleKeyDown}
            />
            {isOpen && (
                <GlobalSearchResults
                    groups={groups}
                    query={query}
                    activeItemId={activeItem?.id}
                    onSelect={handleSelect}
                    onHover={handleHover}
                />
            )}
        </Container>
    );
};
