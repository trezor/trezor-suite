import { AssetSymbol } from '@suite/assets';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { formatStakingAmount } from '@suite-common/earn-staking';
import { type EverstakeInstantFill } from '@suite-common/earn-staking-common';
import { Banner, Column } from '@trezor/components';
import { LightningIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

const getSubheadingTranslationId = (operation: EverstakeInstantFill['operation']) =>
    operation === 'stake'
        ? 'TR_EARN_STAKING_ETH_INSTANTLY_STAKED'
        : 'TR_EARN_STAKING_ETH_INSTANTLY_UNSTAKED_WITH_DAYS';

const getHeadingTranslationId = (operation: EverstakeInstantFill['operation']) =>
    operation === 'stake'
        ? 'TR_EARN_STAKING_ETH_AMOUNT_STAKED_INSTANTLY'
        : 'TR_EARN_STAKING_ETH_AMOUNT_UNSTAKED_INSTANTLY';

type InstantStakeBannerProps = {
    networkSymbol: NetworkSymbol;
    fill: EverstakeInstantFill;
    daysToAddToPool: number | null;
    daysToUnstake: number | null;
    onClose: () => void;
};

export const InstantStakeBanner = ({
    networkSymbol,
    fill,
    daysToAddToPool,
    daysToUnstake,
    onClose,
}: InstantStakeBannerProps) => {
    const amount = (
        <HiddenPlaceholder value={formatStakingAmount({ amount: fill.amount, networkSymbol })} />
    );
    const displaySymbol = <AssetSymbol networkSymbol={networkSymbol} />;
    // The message says nothing of the remainder at zero days, as when the period is unknown.
    const remainingDays = (fill.operation === 'stake' ? daysToAddToPool : daysToUnstake) ?? 0;

    return (
        <Banner
            data-testid="@staking/instant-stake-banner"
            icon={LightningIcon}
            intent="neutral"
            title={
                <span data-testid="@staking/instant-stake-banner/header">
                    <Translation
                        id={getHeadingTranslationId(fill.operation)}
                        values={{ amount, displaySymbol }}
                    />
                </span>
            }
            description={
                <Column gap={8}>
                    <span data-testid="@staking/instant-stake-banner/paragraph">
                        <Translation
                            id={getSubheadingTranslationId(fill.operation)}
                            values={{ amount, displaySymbol, days: remainingDays }}
                        />
                    </span>

                    <Banner.Button
                        data-testid="@staking/instant-stake-banner/got-it-button"
                        onClick={onClose}
                        intent="neutral"
                    >
                        <Translation id="TR_GOT_IT" />
                    </Banner.Button>
                </Column>
            }
        />
    );
};
