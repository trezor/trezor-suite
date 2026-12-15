import React, { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceKey } from '@suite-common/suite-types';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import {
    BottomSheetModal,
    Button,
    Card,
    CardDivider,
    HStack,
    Text,
    TitleHeader,
    VStack,
} from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { StakingDesktopOnlyBottomSheet } from './StakingDesktopOnlyBottomSheet';
import { StakingPromoListItem } from './StakingPromoListItem';
import { StakingPromoListProvider } from './StakingPromoListProvider';
import { selectStakingPromoListDescriptors } from '../../earnScreenSelectors';
import { useMessageSystemEarnDashboard } from '../../hooks/earn/useMessageSystemEarnDashboard';
import { useStakingPromoNavigation } from '../../hooks/staking/useStakingPromoNavigation';
import { EarnEnableNetworkBottomSheet } from '../earn/EarnEnableNetworkBottomSheet';
import { EarnPromoDisabledBanner } from '../earn/EarnPromoDisabledBanner';
import { EarnSelectAccountBottomSheet } from '../earn/EarnSelectAccountBottomSheet';

const StakingPromoListHeader = () => (
    <HStack alignItems="center" spacing="sp8" paddingHorizontal="sp16" paddingVertical="sp8">
        <Icon name="piggyBank" color="contentSecondary" size="mediumLarge" />
        <Text variant="body-md" color="contentSecondary">
            <Translation id="earn.staking" />
        </Text>
    </HStack>
);

type StakingPromoListProps = {
    deviceKey: DeviceKey | undefined;
};

export const StakingPromoList = ({ deviceKey }: StakingPromoListProps) => {
    const { analytics } = useServices(injectNativeAnalytics);
    const { isDisabled } = useMessageSystemEarnDashboard('staking');

    const promoDescriptors = useSelector(selectStakingPromoListDescriptors);

    const {
        selectAccountSheetRef,
        closeSelectAccountSheet,
        onSelectAccountDismiss,
        isSelectAccountViewOnly,
        onAccountPress,
        enableNetworkSheetRef,
        onEnableNetworkPress,
        onEnableNetworkDismiss,
        infoSheetRef,
        unsupportedNetworkSheetRef,
        closeUnsupportedNetworkSheet,
        chosenAccounts,
        pendingEnableSymbol,
        onPromoItemPress,
    } = useStakingPromoNavigation(deviceKey);

    const onItemPress = useCallback(
        (symbol: NetworkSymbol) => {
            analytics.report({
                type: events.earnTilePressedEvent.name,
                payload: { id: symbol, asset: symbol, type: 'staking' },
            });
            onPromoItemPress(symbol);
        },
        [analytics, onPromoItemPress],
    );

    return (
        <>
            <VStack spacing="sp24">
                <Card noPadding borderColor="borderNeutral">
                    <StakingPromoListHeader />

                    {isDisabled ? (
                        <EarnPromoDisabledBanner type="staking" />
                    ) : (
                        <>
                            {promoDescriptors.map(descriptor => (
                                <React.Fragment key={descriptor.id}>
                                    <CardDivider horizontalPadding={0} />
                                    <StakingPromoListItem
                                        deviceKey={deviceKey}
                                        descriptor={descriptor}
                                        onPress={onItemPress}
                                    />
                                </React.Fragment>
                            ))}
                        </>
                    )}
                </Card>

                <StakingPromoListProvider />
            </VStack>

            <EarnSelectAccountBottomSheet
                type="staking"
                isViewOnly={isSelectAccountViewOnly}
                ref={selectAccountSheetRef}
                accounts={chosenAccounts}
                onAccountPress={onAccountPress}
                onClose={closeSelectAccountSheet}
                onDismiss={onSelectAccountDismiss}
            />

            <EarnEnableNetworkBottomSheet
                type="staking"
                ref={enableNetworkSheetRef}
                symbol={pendingEnableSymbol}
                onEnablePress={onEnableNetworkPress}
                onDismiss={onEnableNetworkDismiss}
            />

            <StakingDesktopOnlyBottomSheet ref={infoSheetRef} />

            <BottomSheetModal ref={unsupportedNetworkSheetRef}>
                <VStack spacing="sp24" paddingHorizontal="sp8">
                    <TitleHeader
                        title={<Translation id="moduleSettings.notSupported" />}
                        titleVariant="headline-sm"
                        textAlign="center"
                    />
                    <Button onPress={closeUnsupportedNetworkSheet}>
                        <Translation id="generic.buttons.gotIt" />
                    </Button>
                </VStack>
            </BottomSheetModal>
        </>
    );
};
