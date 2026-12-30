import {
    type EarnAsset,
    type EarnOpportunity,
    getEarnOpportunityProviderName,
} from '@suite-common/earn';
import { type StakingProductType } from '@suite-common/earn-staking-common';
import { useFormatters } from '@suite-common/formatters';
import {
    Badge,
    type BadgeIntent,
    Box,
    Button,
    Card,
    HStack,
    Text,
    VStack,
} from '@suite-native/atoms';
import { TokenIcon } from '@suite-native/icons';
import { Translation, type TxKeyPath } from '@suite-native/intl';

import { EarnRateHeadline } from './EarnRateHeadline';

type OpportunityTexts = {
    titleId?: TxKeyPath;
    descriptionId: TxKeyPath;
    providerId: TxKeyPath;
    tag?: { id: TxKeyPath; intent: BadgeIntent };
};

const STAKING_TEXTS: Record<StakingProductType, OpportunityTexts> = {
    pooled: {
        titleId: 'earn.earnScreen.opportunity.stakingPooled',
        descriptionId: 'earn.earnScreen.opportunity.stakingPooledDescription',
        providerId: 'earn.earnScreen.opportunity.byProvider',
        tag: { id: 'earn.earnScreen.opportunity.tagEasyStart', intent: 'brand' },
    },
    native: {
        titleId: 'earn.earnScreen.opportunity.stakingNative',
        descriptionId: 'earn.earnScreen.opportunity.stakingNativeDescription',
        providerId: 'earn.earnScreen.opportunity.byProvider',
    },
    liquid: {
        titleId: 'earn.earnScreen.opportunity.stakingLiquid',
        descriptionId: 'earn.earnScreen.opportunity.stakingLiquidDescription',
        providerId: 'earn.earnScreen.opportunity.byProvider',
        tag: { id: 'earn.earnScreen.opportunity.tagLiquid', intent: 'info' },
    },
};

const YIELD_TEXTS: OpportunityTexts = {
    descriptionId: 'earn.earnScreen.opportunity.yieldDescription',
    providerId: 'earn.earnScreen.opportunity.poweredByProvider',
    tag: { id: 'earn.earnScreen.opportunity.tagFlexible', intent: 'info' },
};

type EarnOpportunityCardProps = {
    asset: EarnAsset;
    opportunity: EarnOpportunity;
    onPress: (opportunity: EarnOpportunity) => void;
};

export const EarnOpportunityCard = ({ asset, opportunity, onPress }: EarnOpportunityCardProps) => {
    const { NetworkNameFormatter } = useFormatters();
    const { networkSymbol } = opportunity;
    const hasMoreNetworks =
        new Set(asset.opportunities.map(option => option.networkSymbol)).size > 1;
    const texts =
        opportunity.kind === 'yield' ? YIELD_TEXTS : STAKING_TEXTS[opportunity.descriptor.type];
    const tokenAddress =
        opportunity.kind === 'yield' && asset.contractAddress !== null
            ? opportunity.vault.token.address
            : undefined;

    return (
        <Card borderColor="borderNeutral" testID={`@earn/opportunity/${opportunity.id}`}>
            <VStack spacing="sp12">
                <HStack spacing="sp12" alignItems="flex-start">
                    <TokenIcon
                        networkSymbol={networkSymbol}
                        tokenSymbol={tokenAddress === undefined ? networkSymbol : asset.symbol}
                        contractAddress={tokenAddress}
                        showNetworkIcon={hasMoreNetworks}
                        size="medium"
                    />
                    <Box flex={1}>
                        <Text variant="body-md-strong">
                            {opportunity.kind === 'yield'
                                ? (opportunity.vault.outputToken?.name ??
                                  opportunity.vault.token.name)
                                : texts.titleId && (
                                      <Translation
                                          id={texts.titleId}
                                          values={{ name: asset.name }}
                                      />
                                  )}
                        </Text>
                        <Text variant="body-sm" color="contentSecondary">
                            <Translation
                                id={texts.providerId}
                                values={{ provider: getEarnOpportunityProviderName(opportunity) }}
                            />
                            {hasMoreNetworks && (
                                <>
                                    {' • '}
                                    <NetworkNameFormatter value={networkSymbol} />
                                </>
                            )}
                        </Text>
                    </Box>
                    {texts.tag && (
                        <Badge
                            size="small"
                            intent={texts.tag.intent}
                            label={<Translation id={texts.tag.id} />}
                        />
                    )}
                </HStack>

                <Text color="contentSecondary">
                    <Translation id={texts.descriptionId} values={{ symbol: asset.symbol }} />
                </Text>

                <HStack justifyContent="space-between" alignItems="center" spacing="sp12">
                    <EarnRateHeadline rate={opportunity.rate} rateKind={opportunity.rateKind} />
                    <Button
                        size="small"
                        intent="brand"
                        priority="secondary"
                        iconRight="arrowRight"
                        onPress={() => onPress(opportunity)}
                        testID={`@earn/opportunity/${opportunity.id}/start`}
                    >
                        <Translation id="earn.earnScreen.assets.startEarning" />
                    </Button>
                </HStack>
            </VStack>
        </Card>
    );
};
