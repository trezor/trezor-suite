import { Translation } from '@suite/intl';
import { getResourceGain } from '@suite-common/wallet-core';
import { Column, Divider, Row, Text } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { EarnFlowStatusCard } from '#src/components/earn/common/EarnFlowStatusCard';
import { BaseCurrencyValue } from '#src/components/suite/BaseCurrencyValue';
import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';

import { TronResourceAmount } from '../TronResourceAmount';
import { useTronStakeContext } from '../TronStakeContext';
import { TronStakeInfoRow } from '../TronStakeInfoRow';

export const TronUnstakeSummaryCard = () => {
    const { account, actions } = useTronStakeContext();
    const { submitted } = actions;

    if (account.networkType !== 'tron' || !submitted?.resourceType) {
        return null;
    }

    const { amount, resourceType } = submitted;
    const gain = getResourceGain(amount, resourceType, account.misc.tronResources);
    const reduction = gain !== null ? Math.round(gain) : 0;

    return (
        <EarnFlowStatusCard data-testid="@staking/tron-complete/summary-card">
            <TronStakeInfoRow label={<Translation id="TR_EARN_TRON_UNSTAKED" />}>
                <Row alignItems="center" gap={8}>
                    <TokenIcon networkSymbol={account.symbol} size={24} />
                    <Column gap={2} alignItems="flex-end">
                        <Text
                            typographyStyle="body-md-strong"
                            data-testid="@staking/tron-complete/unstaked-amount"
                        >
                            <FormattedCryptoAmount value={amount} networkSymbol={account.symbol} />
                        </Text>
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <BaseCurrencyValue
                                amount={amount}
                                symbol={account.symbol}
                                showApproximationIndicator
                            />
                        </Text>
                    </Column>
                </Row>
            </TronStakeInfoRow>

            <Divider color="borderNeutral" margin={0} />

            <TronStakeInfoRow label={<Translation id="TR_EARN_TRON_RESOURCE_REDUCTION" />}>
                <Text
                    typographyStyle="body-md"
                    data-testid="@staking/tron-complete/resource-reduction"
                >
                    <TronResourceAmount resourceType={resourceType} count={reduction} isReduction />
                </Text>
            </TronStakeInfoRow>
        </EarnFlowStatusCard>
    );
};
