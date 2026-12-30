import { Translation, type TranslationKey } from '@suite/intl';
import { type EarnAsset, type EarnOpportunity } from '@suite-common/earn';
import { type StakingProductType } from '@suite-common/earn-staking-common';
import { getNetwork } from '@suite-common/wallet-config';
import {
    Badge,
    type BadgeIntent,
    Button,
    Card,
    Column,
    Row,
    Text,
    Tooltip,
} from '@trezor/components';
import { ArrowRightIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';

import { EarnAssetEstimate } from './EarnAssetEstimate';
import { EarnRateHeadline } from './EarnRateHeadline';
import { useStartEarning } from './useStartEarning';
import { EARN_PROVIDER_METADATA, isEarnProviderId } from '../../providers/providerMetadata';

type OpportunityTexts = {
    titleId?: TranslationKey;
    descriptionId: TranslationKey;
    providerId: TranslationKey;
    tag?: { id: TranslationKey; intent: BadgeIntent };
};

const STAKING_TEXTS: Record<StakingProductType, OpportunityTexts> = {
    pooled: {
        titleId: 'TR_EARN_OPPORTUNITY_STAKING_POOLED',
        descriptionId: 'TR_EARN_OPPORTUNITY_STAKING_POOLED_DESCRIPTION',
        providerId: 'TR_EARN_OPPORTUNITY_BY_PROVIDER',
        tag: { id: 'TR_EARN_OPPORTUNITY_TAG_EASY_START', intent: 'brand' },
    },
    native: {
        titleId: 'TR_EARN_OPPORTUNITY_STAKING_NATIVE',
        descriptionId: 'TR_EARN_OPPORTUNITY_STAKING_NATIVE_DESCRIPTION',
        providerId: 'TR_EARN_OPPORTUNITY_BY_PROVIDER',
    },
    liquid: {
        titleId: 'TR_EARN_OPPORTUNITY_STAKING_LIQUID',
        descriptionId: 'TR_EARN_OPPORTUNITY_STAKING_LIQUID_DESCRIPTION',
        providerId: 'TR_EARN_OPPORTUNITY_BY_PROVIDER',
        tag: { id: 'TR_EARN_OPPORTUNITY_TAG_LIQUID', intent: 'info' },
    },
};

const YIELD_TEXTS: OpportunityTexts = {
    descriptionId: 'TR_EARN_OPPORTUNITY_YIELD_DESCRIPTION',
    providerId: 'TR_EARN_OPPORTUNITY_POWERED_BY_PROVIDER',
    tag: { id: 'TR_EARN_OPPORTUNITY_TAG_FLEXIBLE', intent: 'info' },
};

const getProviderName = (opportunity: EarnOpportunity): string => {
    if (opportunity.kind === 'yield') return EARN_PROVIDER_METADATA.morpho.name;

    const { providerId }: { providerId: string } = opportunity.descriptor;

    return isEarnProviderId(providerId) ? EARN_PROVIDER_METADATA[providerId].name : providerId;
};

type EarnOpportunityCardProps = {
    asset: EarnAsset;
    opportunity: EarnOpportunity;
};

export const EarnOpportunityCard = ({ asset, opportunity }: EarnOpportunityCardProps) => {
    const { start, isDisabled, accountModal } = useStartEarning(asset, opportunity);
    const hasMoreNetworks =
        new Set(asset.opportunities.map(({ networkSymbol }) => networkSymbol)).size > 1;
    const texts =
        opportunity.kind === 'yield' ? YIELD_TEXTS : STAKING_TEXTS[opportunity.descriptor.type];

    return (
        <Card data-testid={`@earn/opportunity/${opportunity.id}`}>
            <Column gap={16} height="100%" justifyContent="space-between" alignItems="stretch">
                <Column gap={12} alignItems="stretch">
                    <Row justifyContent="space-between" alignItems="flex-start" gap={8}>
                        <Row gap={12} minWidth={0}>
                            <TokenIcon
                                networkSymbol={opportunity.networkSymbol}
                                contractAddress={
                                    opportunity.kind === 'yield' && asset.contractAddress !== null
                                        ? opportunity.vault.token.address
                                        : null
                                }
                                showNetworkIcon={hasMoreNetworks}
                                placeholder={asset.symbol}
                                size={40}
                                isBordered={false}
                                isTransparent
                            />
                            <Column alignItems="flex-start" minWidth={0}>
                                <Text typographyStyle="body-md-strong">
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
                                <Text
                                    typographyStyle="body-sm"
                                    intent="neutral"
                                    priority="secondary"
                                >
                                    <Translation
                                        id={texts.providerId}
                                        values={{ provider: getProviderName(opportunity) }}
                                    />
                                    {hasMoreNetworks &&
                                        ` • ${getNetwork(opportunity.networkSymbol).name}`}
                                </Text>
                            </Column>
                        </Row>
                        {texts.tag && (
                            <Badge intent={texts.tag.intent} size="small">
                                <Translation id={texts.tag.id} />
                            </Badge>
                        )}
                    </Row>
                    <Text intent="neutral" priority="secondary">
                        <Translation id={texts.descriptionId} values={{ symbol: asset.symbol }} />
                    </Text>
                    <EarnAssetEstimate asset={{ ...asset, bestOpportunity: opportunity }} />
                </Column>

                <Row justifyContent="space-between" alignItems="center" gap={8}>
                    <EarnRateHeadline rate={opportunity.rate} rateKind={opportunity.rateKind} />
                    <Tooltip
                        isActive={isDisabled}
                        content={<Translation id="TR_TO_ADD_NEW_ACCOUNT_PLEASE_CONNECT" />}
                    >
                        <Button
                            iconRight={ArrowRightIcon}
                            isDisabled={isDisabled}
                            onClick={start}
                            data-testid={`@earn/opportunity/${opportunity.id}/start`}
                        >
                            <Translation id="TR_EARN_ASSET_START_EARNING" />
                        </Button>
                    </Tooltip>
                </Row>
            </Column>
            {accountModal}
        </Card>
    );
};
