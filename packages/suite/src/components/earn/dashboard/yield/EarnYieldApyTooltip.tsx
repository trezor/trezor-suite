import { type ReactNode, useEffect, useState } from 'react';

import { injectDesktopAnalytics } from '@suite/analytics';
import { events } from '@suite-common/analytics';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type TypographyStyle } from '@trezor/theme';

import { ApyValue } from '#src/views/wallet/staking/components/ApyValue';

import { EarnYieldRateBreakdown } from './EarnYieldRateBreakdown';
import { EarnRateTooltip } from '../../common/EarnRateTooltip';

const APY_TOOLTIP_REPORT_DELAY_MS = 1000;

type EarnYieldApyTooltipProps = {
    vault: YieldDtoV2;
    apyPercentage: number | null;
    networkSymbol: NetworkSymbol;
    typographyStyle?: TypographyStyle;
    children?: ReactNode;
};

export const EarnYieldApyTooltip = ({
    vault,
    apyPercentage,
    networkSymbol,
    typographyStyle = 'body-sm-strong',
    children,
}: EarnYieldApyTooltipProps) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        const timer = setTimeout(() => {
            analytics.report({
                type: events.yieldInteractionEvent.name,
                payload: {
                    element: 'apy-tooltip',
                    networkSymbol,
                    vaultId: vault.id,
                },
            });
        }, APY_TOOLTIP_REPORT_DELAY_MS);

        return () => clearTimeout(timer);
    }, [analytics, isOpen, networkSymbol, vault.id]);

    if (!children && !apyPercentage) {
        return (
            <Text typographyStyle={typographyStyle} intent="neutral" priority="primary">
                <ApyValue apy={apyPercentage} />
            </Text>
        );
    }

    return (
        <Text typographyStyle={typographyStyle} intent="neutral" priority="primary">
            <EarnRateTooltip
                content={
                    <EarnYieldRateBreakdown
                        rewards={vault.rewardRate.components}
                        networkSymbol={networkSymbol}
                        underlyingToken={vault.token}
                    />
                }
                data-testid="@earn/dashboard/apy-percentage"
                onVisibilityChange={setIsOpen}
            >
                {children ?? <ApyValue apy={apyPercentage} />}
            </EarnRateTooltip>
        </Text>
    );
};
