import { FlashList } from '@shopify/flash-list';

import { type StakingPositionEntry } from '@suite-common/earn-staking';
import { TokenMetadataProvider, useTokenMetadataSources } from '@suite-common/token';
import { type YieldListItem } from '@suite-common/wallet-core';
import { BottomSheetModal, type BottomSheetModalRef, Box } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { StakingPositionCard } from '../staking/StakingPositionCard';
import { YieldPositionCard } from '../yield/YieldPositionCard';

type EarnPosition =
    | { kind: 'staking'; key: string; entry: StakingPositionEntry }
    | { kind: 'yield'; key: string; item: YieldListItem };

type EarnPositionsBottomSheetProps = {
    ref: BottomSheetModalRef;
    stakingEntries: readonly StakingPositionEntry[];
    yieldItems: readonly YieldListItem[];
    onClose: () => void;
};

export const EarnPositionsBottomSheet = ({
    ref,
    stakingEntries,
    yieldItems,
    onClose,
}: EarnPositionsBottomSheetProps) => {
    // The modal renders in a portal outside the screen's metadata provider.
    const sources = useTokenMetadataSources();
    const positions: EarnPosition[] = [
        ...stakingEntries.map(entry => ({
            kind: 'staking' as const,
            key: `${entry.accountKey}:${entry.descriptor.id}`,
            entry,
        })),
        ...yieldItems.map(item => ({ kind: 'yield' as const, key: item.id, item })),
    ];

    return (
        <BottomSheetModal
            ref={ref}
            title={<Translation id="earn.earnScreen.activeSheet.positionsTitle" />}
            isCloseDisplayed
            onClose={onClose}
        >
            <TokenMetadataProvider sources={sources}>
                <Box paddingTop="sp16">
                    <FlashList
                        data={positions}
                        keyExtractor={({ key }) => key}
                        getItemType={({ kind }) => kind}
                        renderItem={({ item: position }) =>
                            position.kind === 'staking' ? (
                                <StakingPositionCard entry={position.entry} onClose={onClose} />
                            ) : (
                                <YieldPositionCard item={position.item} onClose={onClose} />
                            )
                        }
                    />
                </Box>
            </TokenMetadataProvider>
        </BottomSheetModal>
    );
};
