import { AssetValue } from '@suite/assets';
import { Translation, type TranslationKey } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import { asAmountUnit } from '@suite-common/wallet-utils';
import { Row, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

type EarnOpportunityPotentialRewardsProps = {
    labelId: TranslationKey;
    networkSymbol: NetworkSymbol;
    /** The token the rewards are in; the native one of the network when left out. */
    contractAddress?: TokenAddress;
    rewards: string;
};

export const EarnOpportunityPotentialRewards = ({
    labelId,
    networkSymbol,
    contractAddress,
    rewards,
}: EarnOpportunityPotentialRewardsProps) => {
    const amount = new BigNumber(rewards);

    if (!amount.gt(0)) return null;

    return (
        <Row gap={4} data-testid="@earn/dashboard/potential-rewards">
            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                <Translation id={labelId} />
            </Text>

            <Text typographyStyle="body-sm-strong" intent="brand">
                <AssetValue
                    amount={asAmountUnit(amount)}
                    networkSymbol={networkSymbol}
                    contractAddress={contractAddress}
                    isCompact
                />
            </Text>
        </Row>
    );
};
