import { type AssetPickerItem, type AssetPickerSection } from './assetPickerTypes';

export const buildAssetPickerListItems = <TValue>(
    sections: readonly AssetPickerSection<TValue>[],
): AssetPickerItem<TValue>[] => {
    const items: AssetPickerItem<TValue>[] = [];

    for (const { label, rows, groups } of sections) {
        const nonEmptyGroups = groups?.filter(group => group.rows.length > 0);
        if (!rows.length && !nonEmptyGroups?.length) continue;

        if (items.length) items.push({ type: 'space' });
        if (label != null) items.push({ type: 'label', label });

        for (const row of rows) {
            items.push({ type: 'row', row });
        }

        if (nonEmptyGroups?.length) items.push({ type: 'groups', groups: nonEmptyGroups });
    }

    return items;
};
