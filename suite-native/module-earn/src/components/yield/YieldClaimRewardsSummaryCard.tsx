import { useRef } from 'react';
import { useSelector } from 'react-redux';

import { events } from '@suite-common/analytics';
import { type DeviceKey } from '@suite-common/suite-types';
import { TokenMetadataProvider } from '@suite-common/token';
import {
    type EarnListRootState,
    selectYieldClaimAccountItems,
    selectYieldClaimListItems,
    selectYieldClaimTokens,
    selectYieldClaimTotalFiatAmount,
    selectYieldListItems,
    useYieldClaimRewardsWithFiat,
    useYieldOpportunities,
} from '@suite-common/wallet-core';
import { injectNativeAnalytics } from '@suite-native/analytics';
import {
    BannerInline,
    Button,
    CardDivider,
    HStack,
    Text,
    VStack,
    useBottomSheetModal,
} from '@suite-native/atoms';
import { useMessageSystemYield, useStablecoinYieldFirmwareUpdateAlert } from '@suite-native/earn';
import { BaseCurrencyAmountFormatter } from '@suite-native/formatters';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';

import { YieldClaimRewardsBottomSheet } from './YieldClaimRewardsBottomSheet';
import { yieldClaimAccountItemsToTokenMetadataSources } from '../../utils/yield/yieldClaimAccountItemsToTokenMetadataSources';
import { EarnClaimTokenIconSet } from '../earn/EarnClaimTokenIconSet';

type YieldClaimRewardsSummaryCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const YieldClaimRewardsSummaryCard = ({ deviceKey }: YieldClaimRewardsSummaryCardProps) => {
    const { analytics } = useServices(injectNativeAnalytics);
    const isClaimSelectionPendingRef = useRef(false);
    const { isFirmwareSupported, showFirmwareUpdateAlert } =
        useStablecoinYieldFirmwareUpdateAlert(deviceKey);

    const {
        isDisabled: isClaimFeatureDisabled,
        content: claimDisabledContent,
        variant: claimDisabledVariant,
    } = useMessageSystemYield('claim');

    const { yieldOpportunities } = useYieldOpportunities();

    const positions = useSelector((state: EarnListRootState) =>
        selectYieldListItems(state, yieldOpportunities, deviceKey),
    );

    const { claimRewardsWithFiat, isClaimLoading } = useYieldClaimRewardsWithFiat(deviceKey);

    const claimItems = useSelector((state: EarnListRootState) =>
        selectYieldClaimListItems(state, claimRewardsWithFiat, deviceKey),
    );

    const claimTokens = useSelector((state: EarnListRootState) =>
        selectYieldClaimTokens(state, claimRewardsWithFiat, deviceKey),
    );

    const claimAccountItems = useSelector((state: EarnListRootState) =>
        selectYieldClaimAccountItems(state, claimRewardsWithFiat, yieldOpportunities, deviceKey),
    );

    const totalClaimableFiatAmount = useSelector((state: EarnListRootState) =>
        selectYieldClaimTotalFiatAmount(state, claimRewardsWithFiat, deviceKey),
    );

    const {
        bottomSheetRef: yieldClaimRewardsSheetRef,
        openModal: openYieldClaimRewardsSheet,
        closeModal: closeYieldClaimRewardsSheet,
    } = useBottomSheetModal();

    const firstToken = claimTokens[0];

    const isClaimDisabled = claimItems.length === 0 || isClaimLoading || isClaimFeatureDisabled;

    const onClaimRewardsPress = () => {
        if (isClaimDisabled) return;

        analytics.report({
            type: events.yieldInteractionEvent.name,
            payload: { element: 'earn-dashboard-claim-rewards' },
        });

        if (!isFirmwareSupported('claim')) {
            showFirmwareUpdateAlert();

            return;
        }

        isClaimSelectionPendingRef.current = true;
        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                action: 'continue',
                from: 'earn-dashboard',
                to: 'claim-select-account-modal',
            },
        });
        openYieldClaimRewardsSheet();
    };

    const onClaimAccountSelect = () => {
        isClaimSelectionPendingRef.current = false;
        closeYieldClaimRewardsSheet();
    };

    const onClaimSelectionDismiss = () => {
        if (!isClaimSelectionPendingRef.current) return;
        isClaimSelectionPendingRef.current = false;
        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                action: 'cancel',
                from: 'claim-select-account-modal',
                to: 'claim-select-account-modal',
            },
        });
    };

    const content = (
        <>
            {positions.length > 0 && <CardDivider horizontalPadding={0} />}

            <VStack spacing="sp12" padding="sp16">
                {isClaimFeatureDisabled && claimDisabledContent && (
                    <BannerInline
                        intent={claimDisabledVariant ?? 'warning'}
                        title={claimDisabledContent}
                    />
                )}

                <HStack spacing="sp24" alignItems="center">
                    <VStack spacing="sp4" flex={1}>
                        <Text variant="body-md" color="contentSecondary">
                            <Translation id="earn.earnScreen.depositsCard.availableRewards" />
                        </Text>

                        <HStack spacing="sp4" alignItems="center" flexWrap="wrap">
                            {!isClaimLoading && totalClaimableFiatAmount !== null ? (
                                <HStack spacing="sp1">
                                    <Text variant="body-md-strong">{'≈\u00A0'}</Text>

                                    <BaseCurrencyAmountFormatter
                                        value={totalClaimableFiatAmount}
                                        variant="body-md-strong"
                                    />
                                </HStack>
                            ) : (
                                <BaseCurrencyAmountFormatter
                                    value={totalClaimableFiatAmount}
                                    variant="body-md-strong"
                                    // The user needs to see the total rewards they are about to claim.
                                    discreetMode="disabled"
                                    isLoading={isClaimLoading}
                                />
                            )}

                            {!isClaimLoading && firstToken && (
                                <Translation
                                    id="earn.earnScreen.depositsCard.rewardsSummary"
                                    values={{
                                        tokenCount: claimTokens.length,
                                        tokenSymbol: firstToken.symbol,
                                        accountCount: claimItems.length,
                                        text: chunks => (
                                            <Text variant="body-sm" color="contentSecondary">
                                                {chunks}
                                            </Text>
                                        ),
                                        tokenIcons: () => (
                                            <EarnClaimTokenIconSet tokens={claimTokens} />
                                        ),
                                        accountIcon: () => (
                                            <Icon
                                                name="wallet"
                                                size="small"
                                                color="contentSecondary"
                                            />
                                        ),
                                    }}
                                />
                            )}
                        </HStack>
                    </VStack>

                    <Button
                        size="medium"
                        intent="brand"
                        priority="secondary"
                        isDisabled={isClaimDisabled}
                        isLoading={isClaimLoading}
                        onPress={onClaimRewardsPress}
                    >
                        <Translation id="earn.earnScreen.depositsCard.claimRewardsButton" />
                    </Button>
                </HStack>
            </VStack>

            <YieldClaimRewardsBottomSheet
                ref={yieldClaimRewardsSheetRef}
                items={claimAccountItems}
                onClose={closeYieldClaimRewardsSheet}
                onAccountSelect={onClaimAccountSelect}
                onDismiss={onClaimSelectionDismiss}
            />
        </>
    );

    return (
        <TokenMetadataProvider
            sources={yieldClaimAccountItemsToTokenMetadataSources(claimAccountItems)}
        >
            {content}
        </TokenMetadataProvider>
    );
};
