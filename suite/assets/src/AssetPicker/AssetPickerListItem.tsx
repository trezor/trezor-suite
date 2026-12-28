import { Box } from '@trezor/components';
import { exhaustive } from '@trezor/type-utils';

import { AssetPickerAssetRow } from './AssetPickerAssetRow';
import { AssetPickerExpandableGroup } from './AssetPickerExpandableGroup';
import { AssetPickerGroupsCard } from './AssetPickerGroupsCard';
import { AssetPickerSectionLabel } from './AssetPickerSectionLabel';
import { type AssetPickerItem } from './assetPickerTypes';

type AssetPickerListItemProps<TValue> = {
    item: AssetPickerItem<TValue> & { height: number };
    expandedKeys: ReadonlySet<string>;
    onToggle: (key: string) => void;
    onSelect: (value: TValue) => void;
};

export function AssetPickerListItem<TValue>({
    item,
    expandedKeys,
    onToggle,
    onSelect,
}: AssetPickerListItemProps<TValue>) {
    switch (item.type) {
        case 'label':
            return <AssetPickerSectionLabel label={item.label} />;
        case 'space':
            return <Box height={item.height} />;
        case 'row':
            return <AssetPickerAssetRow row={item.row} onSelect={onSelect} />;
        case 'groups':
            return (
                <AssetPickerGroupsCard height={item.height}>
                    {item.groups.map(group => (
                        <AssetPickerExpandableGroup
                            key={group.key}
                            group={group}
                            isExpanded={expandedKeys.has(group.key)}
                            onToggle={onToggle}
                            onSelect={onSelect}
                        />
                    ))}
                </AssetPickerGroupsCard>
            );
        default:
            return exhaustive(item);
    }
}
