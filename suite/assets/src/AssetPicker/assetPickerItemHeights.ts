import { exhaustive } from '@trezor/type-utils';

import { type AssetPickerItem } from './assetPickerTypes';
import { ASSET_ITEM_HEIGHT } from '../AssetItem/assetItemConstants';

export const GROUP_HEADER_HEIGHT = 48;
export const GROUP_CARD_PADDING = 2;

export const getExpandableGroupContentHeight = (rowCount: number) => rowCount * ASSET_ITEM_HEIGHT;

export const getExpandableGroupHeight = (isExpanded: boolean, rowCount: number) =>
    GROUP_HEADER_HEIGHT + (isExpanded ? getExpandableGroupContentHeight(rowCount) : 0);

export const getAssetPickerItemHeight = (
    item: AssetPickerItem<unknown>,
    expandedKeys: ReadonlySet<string>,
): number => {
    switch (item.type) {
        case 'row':
            return ASSET_ITEM_HEIGHT;
        case 'label':
        case 'space':
            return 24;
        case 'groups':
            return item.groups.reduce(
                (height, { key, rows }) =>
                    height + getExpandableGroupHeight(expandedKeys.has(key), rows.length),
                2 * GROUP_CARD_PADDING,
            );
        default:
            return exhaustive(item);
    }
};
