import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type StakingPositionNotice } from '@suite-common/earn-staking';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { Icon, Paragraph, Row } from '@trezor/components';
import { InfoIcon, WarningIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useFormatApy } from '#src/hooks/earn/useFormatApy';

type EarnStakingOutdatedProviderProps = {
    apy: number | null;
    notice: StakingPositionNotice | null;
    networkSymbol: NetworkSymbol;
};

export const EarnStakingOutdatedProvider = ({
    apy,
    notice,
    networkSymbol,
}: EarnStakingOutdatedProviderProps) => {
    const formatApyValue = useFormatApy();
    const hasOutdatedProvider = notice?.kind === 'outdated-provider';
    const intent = hasOutdatedProvider ? 'warning' : 'info';

    const description = isApyAvailable(apy) ? (
        <Translation
            id="TR_EARN_STAKING_ADA_DASHBOARD_OUTDATED_PROVIDER"
            values={{ apy: formatApyValue(apy) }}
        />
    ) : (
        <Translation id="TR_EARN_STAKING_ADA_DASHBOARD_OUTDATED_PROVIDER_NO_APY" />
    );

    return (
        <Row gap={4}>
            <Icon as={hasOutdatedProvider ? WarningIcon : InfoIcon} size={20} intent={intent} />
            <Paragraph typographyStyle="body-sm" intent={intent}>
                {notice?.kind === 'no-stake-pool' ? (
                    <Translation
                        id="TR_EARN_STAKING_ADA_NO_POOL_TITLE"
                        values={{ displaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                    />
                ) : (
                    description
                )}
            </Paragraph>
        </Row>
    );
};
