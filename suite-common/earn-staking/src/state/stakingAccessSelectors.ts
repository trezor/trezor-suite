import { type DeviceRootState, selectDeviceFirmwareVersionArray } from '@suite-common/device';
import type {
    FirmwareVersion,
    StakingNetworkType,
    StakingOperation,
    StakingPlatform,
    StakingPlatformSupport,
    StakingProductAccess,
    StakingProductDescriptor,
    StakingProductId,
} from '@suite-common/earn-staking-common';
import {
    type FeatureDomain,
    type MessageSystemRootState,
    selectFeatureMessageContent,
    selectIsFeatureDisabled,
    selectMessageSystem,
} from '@suite-common/message-system';
import { type NetworksRootState, selectSupportedNetworkSymbols } from '@suite-common/networks';
import { type RegionsRootState, selectIsRegionRestricted } from '@suite-common/regions';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import type { AccountKey } from '@suite-common/wallet-types';
import { isTestnet } from '@suite-common/wallet-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';
import {
    createWeakMapSelector,
    returnStableArrayIfEmpty,
    weakMapMemoize,
} from '@trezor/redux-utils';
import { type VersionArray, versionUtils } from '@trezor/utils';

import {
    selectCountedStakingPositionEntriesByAccount,
    selectStakingAccountPositionEntry,
    selectStakingPositionEntriesByAccount,
} from './stakingAccountSelectors';
import type { StakingRootState } from './stakingReducer';
import {
    selectStakingPlatform,
    selectStakingPosition,
    selectStakingProductDescriptor,
    selectStakingProductDescriptors,
    selectStakingProductDescriptorsBySymbol,
} from './stakingSelectors';
import { isStakingPositionDelegatedOutside } from '../utils/isStakingPositionDelegatedOutside';

export type StakingDisabledOperationReason =
    | { kind: 'message-system'; feature: string }
    | { kind: 'firmware'; minFirmware: FirmwareVersion };

export type StakingDisabledOperations = Partial<
    Record<StakingOperation, StakingDisabledOperationReason>
>;

export type ResolvedStakingProductAccess = {
    access: StakingProductAccess;
    operations: readonly StakingOperation[];
    disabled: StakingDisabledOperations;
};

export type StakingAccessRootState = StakingRootState & RegionsRootState & DeviceRootState;

export type StakingPromoRootState = StakingRootState & NetworksRootState & RegionsRootState;

export type StakingAccountProductRootState = StakingRootState & AccountsRootState;

const NO_OPERATIONS: readonly StakingOperation[] = [];

const NO_DISABLED_OPERATIONS: StakingDisabledOperations = {};

const HIDDEN: ResolvedStakingProductAccess = {
    access: 'hidden',
    operations: NO_OPERATIONS,
    disabled: NO_DISABLED_OPERATIONS,
};

const createStableDescriptors = weakMapMemoize(
    (...descriptors: StakingProductDescriptor[]) => descriptors,
);

// The descriptor keeps its keys as plain strings, since the contracts cannot name the message
// system; a key the message system does not know is simply never disabled.
const toFeatureDomain = (feature: string) => feature as FeatureDomain;

const selectProductDescriptorParam = (state: StakingRootState, productId: StakingProductId) =>
    selectStakingProductDescriptor(state, productId);

const selectAreTestnetsEnabledParam = (_state: StakingRootState, areTestnetsEnabled: boolean) =>
    areTestnetsEnabled;

// The operations a platform offers: its own list where it manages the product, else the product's.
const getPlatformOperations = (
    descriptor: StakingProductDescriptor,
    support: StakingPlatformSupport,
): readonly StakingOperation[] =>
    support.access === 'manage'
        ? (support.operations ?? descriptor.operations)
        : descriptor.operations;

type GetDisabledReasonParams = {
    descriptor: StakingProductDescriptor;
    operation: StakingOperation;
    messageSystem: MessageSystemRootState['messageSystem'];
    firmware: VersionArray | null;
};

const getDisabledReason = ({
    descriptor,
    operation,
    messageSystem,
    firmware,
}: GetDisabledReasonParams): StakingDisabledOperationReason | null => {
    const feature = descriptor.messageSystemFeatures[operation];

    if (
        feature !== undefined &&
        selectIsFeatureDisabled({ messageSystem }, toFeatureDomain(feature))
    ) {
        return { kind: 'message-system', feature };
    }

    const minFirmware = descriptor.minFirmware[operation];

    if (
        minFirmware !== undefined &&
        (firmware === null || !versionUtils.isNewerOrEqual(firmware, minFirmware))
    ) {
        return { kind: 'firmware', minFirmware };
    }

    return null;
};

// A Tron freeze grants network resources. Only the subsequent vote earns rewards.
// A Cardano governance vote can be required to withdraw rewards.
export const isRegionRestrictedStakingOperation = (
    networkType: StakingNetworkType,
    operation: StakingOperation,
) =>
    operation === 'redelegate' ||
    (networkType === 'tron' ? operation === 'vote' : operation === 'stake');

export const selectStakingProductAccess = createWeakMapSelector(
    [
        selectProductDescriptorParam,
        selectStakingPlatform,
        selectMessageSystem,
        selectDeviceFirmwareVersionArray,
        selectIsRegionRestricted,
    ],
    (
        descriptor,
        platform,
        messageSystem,
        firmware,
        isRegionRestricted,
    ): ResolvedStakingProductAccess => {
        if (descriptor === null || platform === null) return HIDDEN;

        const support = descriptor.platforms[platform];

        if (support.access !== 'manage') {
            return {
                access: support.access,
                operations: NO_OPERATIONS,
                disabled: NO_DISABLED_OPERATIONS,
            };
        }

        const disabled: StakingDisabledOperations = {};

        const operations = getPlatformOperations(descriptor, support).filter(operation => {
            if (
                isRegionRestricted &&
                isRegionRestrictedStakingOperation(descriptor.networkType, operation)
            ) {
                return false;
            }

            const reason = getDisabledReason({ descriptor, operation, messageSystem, firmware });

            if (reason === null) return true;

            disabled[operation] = reason;

            return false;
        });

        return { access: 'manage', operations, disabled };
    },
);

// The message-system switch of an operation, whatever the platform offers: a promotion hides a
// product whose stake is switched off even where the product is only shown.
export const selectIsStakingOperationDisabled = (
    state: StakingRootState & MessageSystemRootState,
    productId: StakingProductId,
    operation: StakingOperation,
): boolean => {
    const feature = selectStakingProductDescriptor(state, productId)?.messageSystemFeatures[
        operation
    ];

    return feature !== undefined && selectIsFeatureDisabled(state, toFeatureDomain(feature));
};

export const selectStakingOperationMessageContent = (
    state: StakingRootState & MessageSystemRootState,
    productId: StakingProductId,
    operation: StakingOperation,
    locale: string,
): string | null => {
    const feature = selectStakingProductDescriptor(state, productId)?.messageSystemFeatures[
        operation
    ];

    if (feature === undefined) return null;

    return selectFeatureMessageContent(state, toFeatureDomain(feature), locale) ?? null;
};

const isStakeableOnPlatform = (
    descriptor: StakingProductDescriptor,
    platform: StakingPlatform | null,
): boolean => {
    if (platform === null) return false;

    const support = descriptor.platforms[platform];

    return (
        support.access !== 'hidden' && getPlatformOperations(descriptor, support).includes('stake')
    );
};

export const selectStakeableStakingProductDescriptorsBySymbol = createWeakMapSelector(
    [selectStakingProductDescriptorsBySymbol, selectStakingPlatform],
    (descriptors, platform): readonly StakingProductDescriptor[] =>
        returnStableArrayIfEmpty(
            createStableDescriptors(
                ...descriptors.filter(descriptor => isStakeableOnPlatform(descriptor, platform)),
            ),
        ),
);

// The first stakeable product stands for the network until a second provider exists.
export const selectStakeableStakingProductDescriptorBySymbol = (
    state: StakingRootState,
    networkSymbol: NetworkSymbol,
): StakingProductDescriptor | null =>
    selectStakeableStakingProductDescriptorsBySymbol(state, networkSymbol)[0] ?? null;

export const selectIsStakingManageableSymbol = (
    state: StakingAccessRootState,
    networkSymbol: NetworkSymbol,
): boolean => {
    const descriptor = selectStakeableStakingProductDescriptorBySymbol(state, networkSymbol);

    return (
        descriptor !== null && selectStakingProductAccess(state, descriptor.id).access === 'manage'
    );
};

// The product an account is quoted a rate or a period on: the position's own while it is delegated
// somewhere, else the one the network stakes on, which legacy promoted to a stake key without a pool.
export const selectStakingAccountRateProductDescriptor = (
    state: StakingAccountProductRootState,
    accountKey: AccountKey,
): StakingProductDescriptor | null => {
    const entry = selectStakingAccountPositionEntry(state, accountKey);

    if (entry !== null && entry.position.targets.length > 0) {
        return entry.descriptor;
    }

    const account = selectAccountByKey(state, accountKey);

    if (!account) {
        return null;
    }

    return selectStakeableStakingProductDescriptorBySymbol(state, account.symbol);
};

// The product the staking of an account is shown on. Navigation asks for none and the position page
// for the one its link names, so both read the same rules and a page opened by navigation stays on
// its product. Without a product asked for, it is the counted position's, else the one the account
// is rated on, so an account without a position lands on the first stake. A product asked for stays
// while the account holds it. Products that exclude each other on an account lead to the one the
// account holds, so a link outlives a change of the provider; a product that holds nothing and takes
// no new stake leads to the one the network stakes on, so the page can still offer the first stake.
export const selectStakingAccountShownProductDescriptor = (
    state: StakingAccountProductRootState,
    accountKey: AccountKey,
    productId: StakingProductId | null = null,
): StakingProductDescriptor | null => {
    if (productId === null) {
        return (
            selectStakingAccountPositionEntry(state, accountKey)?.descriptor ??
            selectStakingAccountRateProductDescriptor(state, accountKey)
        );
    }

    const descriptor = selectStakingProductDescriptor(state, productId);

    if (descriptor === null || selectStakingPosition(state, accountKey, productId) !== null) {
        return descriptor;
    }

    if (descriptor.exclusivity === 'account') {
        const heldEntry = selectStakingPositionEntriesByAccount(state, accountKey).find(
            entry =>
                entry.descriptor.exclusivity === 'account' &&
                entry.descriptor.networkSymbol === descriptor.networkSymbol,
        );

        if (heldEntry !== undefined) {
            return heldEntry.descriptor;
        }
    }

    if (isStakeableOnPlatform(descriptor, selectStakingPlatform(state))) {
        return descriptor;
    }

    return (
        selectStakeableStakingProductDescriptorBySymbol(state, descriptor.networkSymbol) ??
        descriptor
    );
};

// Any counted position of the account is delegated to an operator Suite does not offer.
export const selectIsStakingAccountDelegatedOutside = (
    state: StakingRootState,
    accountKey: AccountKey,
): boolean =>
    selectCountedStakingPositionEntriesByAccount(state, accountKey).some(
        isStakingPositionDelegatedOutside,
    );

export const STAKING_PROMOTION_SCOPES = ['offered', 'manageable'] as const;

/** `offered`: every product the platform shows; `manageable`: only what it can stake into. */
export type StakingPromotionScope = (typeof STAKING_PROMOTION_SCOPES)[number];

// Promotions advertise mainnet products only, whatever the testnets setting.
export const selectIsStakingPromotedSymbol = (
    state: StakingAccessRootState,
    networkSymbol: NetworkSymbol,
    scope: StakingPromotionScope,
): boolean => {
    if (isTestnet(networkSymbol) || selectIsRegionRestricted(state)) {
        return false;
    }

    return scope === 'manageable'
        ? selectIsStakingManageableSymbol(state, networkSymbol)
        : selectStakeableStakingProductDescriptorBySymbol(state, networkSymbol) !== null;
};

export const selectStakingPromoProductDescriptors = createWeakMapSelector(
    [
        selectStakingProductDescriptors,
        selectStakingPlatform,
        selectSupportedNetworkSymbols,
        selectAreTestnetsEnabledParam,
        selectIsRegionRestricted,
    ],
    (
        descriptors,
        platform,
        supportedNetworkSymbols,
        areTestnetsEnabled,
        isRegionRestricted,
    ): readonly StakingProductDescriptor[] => {
        if (isRegionRestricted) return returnStableArrayIfEmpty([]);

        return returnStableArrayIfEmpty(
            createStableDescriptors(
                ...descriptors
                    .filter(
                        descriptor =>
                            isStakeableOnPlatform(descriptor, platform) &&
                            (areTestnetsEnabled || !isTestnet(descriptor.networkSymbol)),
                    )
                    .toSorted(
                        (a, b) =>
                            supportedNetworkSymbols.indexOf(a.networkSymbol) -
                            supportedNetworkSymbols.indexOf(b.networkSymbol),
                    ),
            ),
        );
    },
);
