import {
    type AssetTableState,
    type HiddenTokenReason,
    selectHiddenAssetKeys,
} from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { createWeakMapSelector } from '@trezor/redux-utils';

export type HiddenTokensListEntry =
    | { type: 'section-header'; reason: HiddenTokenReason }
    | { type: 'asset'; assetKey: WalletAssetKey };

const createMemoizedSelector = createWeakMapSelector.withTypes<AssetTableState>();

const toSectionEntries = (
    reason: HiddenTokenReason,
    assetKeys: readonly WalletAssetKey[],
): HiddenTokensListEntry[] =>
    assetKeys.length > 0
        ? [
              { type: 'section-header', reason },
              ...assetKeys.map(assetKey => ({ type: 'asset' as const, assetKey })),
          ]
        : [];

export const selectHiddenTokensListEntries = createMemoizedSelector(
    [
        (state: AssetTableState, deviceKey: DeviceKey | undefined) =>
            selectHiddenAssetKeys(state, 'hiddenByUser', undefined, deviceKey),
        (state: AssetTableState, deviceKey: DeviceKey | undefined) =>
            selectHiddenAssetKeys(state, 'unrecognized', undefined, deviceKey),
    ],
    (hiddenByUserAssetKeys, unrecognizedAssetKeys): readonly HiddenTokensListEntry[] => [
        ...toSectionEntries('hiddenByUser', hiddenByUserAssetKeys),
        ...toSectionEntries('unrecognized', unrecognizedAssetKeys),
    ],
);
