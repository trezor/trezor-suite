import { type ReactNode, type RefObject, useRef, useState } from 'react';

import { Column } from '@trezor/components';

import { AssetPickerListItem } from './AssetPickerListItem';
import { getAssetPickerItemHeight } from './assetPickerItemHeights';
import { type AssetPickerSection } from './assetPickerTypes';
import { buildAssetPickerListItems } from './buildAssetPickerListItems';
import { AssetsList, LIST_MIN_HEIGHT } from '../AssetsList';
import { useListScrollReset } from '../useListScrollReset';

type AssetPickerListProps<TValue> = {
    sections: readonly AssetPickerSection<TValue>[];
    onSelect: (value: TValue) => void;
    emptyState: ReactNode;
    height?: number;
    minHeight?: number;
    resetScrollKey?: string;
    ref?: RefObject<HTMLDivElement | null>;
};

export function AssetPickerList<TValue>({
    sections,
    onSelect,
    emptyState,
    height = 480,
    minHeight = LIST_MIN_HEIGHT,
    resetScrollKey = '',
    ref,
}: AssetPickerListProps<TValue>) {
    const [expandedKeys, setExpandedKeys] = useState(() => new Set<string>());
    const internalRef = useRef<HTMLDivElement>(null);
    const listRef = ref ?? internalRef;
    useListScrollReset(listRef, resetScrollKey);

    const toggleGroup = (key: string) => {
        setExpandedKeys(previous => {
            const next = new Set(previous);
            if (next.has(key)) {
                next.delete(key);
            } else {
                next.add(key);
            }

            return next;
        });
    };

    const items = buildAssetPickerListItems(sections);
    if (!items.length) {
        return (
            <Column
                alignItems="center"
                justifyContent="center"
                height={height}
                minHeight={minHeight}
            >
                {emptyState}
            </Column>
        );
    }

    return (
        <AssetsList
            items={items}
            getItemHeight={item => getAssetPickerItemHeight(item, expandedKeys)}
            renderItem={item => (
                <AssetPickerListItem
                    item={item}
                    expandedKeys={expandedKeys}
                    onToggle={toggleGroup}
                    onSelect={onSelect}
                />
            )}
            ref={listRef}
            height={height}
            minHeight={minHeight}
        />
    );
}
