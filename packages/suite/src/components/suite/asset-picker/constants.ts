import { type FrameProps } from '@trezor/components';
import { type SpacingValue } from '@trezor/theme';

import type { AssetGroupSpaceSize } from '#src/components/suite/asset-picker/types';

export const ASSET_ROW_GROUP_LABEL_HEIGHT = 24;
export const ASSET_ROW_HEIGHTS_BY_SIZE = {
    md: 24,
    lg: 32,
} as const satisfies Record<AssetGroupSpaceSize, number>;

export const EXPANDABLE_ASSET_ROW_GROUP_HEADER_HEIGHT = 46;
export const ASSET_GROUP_CARD_PADDING = 2 satisfies SpacingValue;

export const GROUPED_ASSET_ROW_FRAME = {
    borderRadius: 0,
    padding: { vertical: 12, horizontal: 16 },
} satisfies Pick<FrameProps, 'borderRadius' | 'padding'>;
