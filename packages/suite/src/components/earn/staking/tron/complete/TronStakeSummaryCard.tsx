import { HiddenNumericalValue } from '@suite/discreet-mode';
import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { getResourceGain } from '@suite-common/wallet-core';
import { type TronResourceType } from '@suite-common/wallet-types';
import { Column, Divider, Row, Text } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { EarnFlowStatusCard } from '#src/components/earn/common/EarnFlowStatusCard';
import { BaseCurrencyValue } from '#src/components/suite/BaseCurrencyValue';
import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';

import { useTronStakeContext } from '../TronStakeContext';
import { TronStakeInfoRow } from '../TronStakeInfoRow';
import { getRepresentativeName, parseVoteCount } from '../utils/voteUtils';
import { TronRepresentativeApr } from '../vote/TronRepresentativeApr';

const RESOURCE_LABEL: Record<TronResourceType, TranslationKey> = {
    bandwidth: 'TR_EARN_TRON_BANDWIDTH',
    energy: 'TR_EARN_TRON_ENERGY',
};

export const TronStakeSummaryCard = () => {
    // React Compiler: `getValues` keeps one identity for the form's whole life, so a compiled
    // render-time read of it freezes on the first render. Remove once these reads move to
    // `useWatch` or out of render.
    'use no memo';

    const { translationString } = useTranslation();
    const { account, form, representatives, actions } = useTronStakeContext();
    const { freeze } = actions;

    const voteAllocations = form.methods.getValues('voteAllocations');
    const allocations = voteAllocations.filter(({ votes }) => (parseVoteCount(votes) ?? 0) > 0);
    const hasAllocations = allocations.length > 0;

    const tronResources = account.networkType === 'tron' ? account.misc.tronResources : undefined;
    const gain = freeze ? getResourceGain(freeze.amount, freeze.resourceType, tronResources) : null;

    return (
        <EarnFlowStatusCard data-testid="@staking/tron-complete/summary-card">
            {freeze || hasAllocations ? (
                <>
                    {freeze && (
                        <>
                            <TronStakeInfoRow label={<Translation id="TR_EARN_TRON_SUPPLIED" />}>
                                <Row alignItems="center" gap={8}>
                                    <TokenIcon networkSymbol={account.symbol} size={24} />
                                    <Column gap={2} alignItems="flex-end">
                                        <Text
                                            typographyStyle="body-md-strong"
                                            data-testid="@staking/tron-complete/supplied-amount"
                                        >
                                            <FormattedCryptoAmount
                                                value={freeze.amount}
                                                networkSymbol={account.symbol}
                                            />
                                        </Text>
                                        <Text
                                            typographyStyle="body-sm"
                                            intent="neutral"
                                            priority="secondary"
                                        >
                                            <BaseCurrencyValue
                                                amount={freeze.amount}
                                                symbol={account.symbol}
                                                showApproximationIndicator
                                            />
                                        </Text>
                                    </Column>
                                </Row>
                            </TronStakeInfoRow>
                            <Divider color="borderNeutral" margin={0} />
                            <TronStakeInfoRow
                                label={<Translation id="TR_EARN_TRON_EARNED_RESOURCE" />}
                            >
                                <Text
                                    typographyStyle="body-md-strong"
                                    data-testid="@staking/tron-complete/earned-resource"
                                >
                                    <Translation
                                        id={RESOURCE_LABEL[freeze.resourceType]}
                                        values={{ count: gain !== null ? Math.round(gain) : 0 }}
                                    />
                                </Text>
                            </TronStakeInfoRow>
                        </>
                    )}
                    {hasAllocations && (
                        <>
                            {freeze && <Divider color="borderNeutral" margin={0} />}
                            <Row
                                gap={16}
                                alignItems="flex-start"
                                padding={{ vertical: 16, horizontal: 20 }}
                            >
                                <Text typographyStyle="body-md">
                                    <Translation id="TR_TRON_VOTES" />
                                </Text>
                                <Column
                                    gap={12}
                                    flex="1"
                                    minWidth={0}
                                    data-testid="@staking/tron-complete/vote-allocations"
                                >
                                    {allocations.map(({ address, votes }) => (
                                        <Row
                                            key={address}
                                            justifyContent="space-between"
                                            alignItems="center"
                                            gap={12}
                                            data-testid={`@staking/tron-vote/allocation-row/${address}`}
                                        >
                                            <Column gap={2} flex="1" minWidth={0}>
                                                <Text
                                                    typographyStyle="body-md"
                                                    overflowWrap="anywhere"
                                                    data-testid="@staking/tron-representative/name"
                                                >
                                                    {getRepresentativeName(
                                                        address,
                                                        representatives.data,
                                                    ) ?? address}
                                                </Text>
                                                <Text
                                                    typographyStyle="body-sm"
                                                    intent="neutral"
                                                    priority="secondary"
                                                    data-testid="@staking/tron-vote/allocation-row-votes"
                                                >
                                                    <HiddenNumericalValue
                                                        value={translationString(
                                                            'TR_TRON_TX_VOTED_VOTES',
                                                            { votes: Number(votes) },
                                                        )}
                                                    />
                                                </Text>
                                            </Column>
                                            <Text
                                                typographyStyle="body-md-strong"
                                                textWrap="nowrap"
                                                data-testid="@staking/tron-vote/allocation-row-apr"
                                            >
                                                <TronRepresentativeApr
                                                    address={address}
                                                    representatives={representatives.data}
                                                />{' '}
                                                <Translation id="TR_EARN_TRON_APR_LABEL" />
                                            </Text>
                                        </Row>
                                    ))}
                                </Column>
                            </Row>
                        </>
                    )}
                </>
            ) : null}
        </EarnFlowStatusCard>
    );
};
