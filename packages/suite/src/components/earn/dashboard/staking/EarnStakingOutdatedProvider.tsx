import { Translation } from '@suite/intl';
import { type StakingPositionNotice } from '@suite-common/earn-staking';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { Icon, Paragraph, Row } from '@trezor/components';
import { InfoIcon, WarningIcon } from '@trezor/icons';

import { useFormatApy } from '#src/hooks/earn/useFormatApy';

type EarnStakingOutdatedProviderProps = {
    apy: number | null;
    notice: StakingPositionNotice | null;
};

export const EarnStakingOutdatedProvider = ({ apy, notice }: EarnStakingOutdatedProviderProps) => {
    const formatApyValue = useFormatApy();
    const hasOutdatedProvider = notice?.kind === 'outdated-provider';
    const intent = hasOutdatedProvider ? 'warning' : 'info';

    return (
        <Row gap={4}>
            <Icon as={hasOutdatedProvider ? WarningIcon : InfoIcon} size={20} intent={intent} />
            <Paragraph typographyStyle="body-sm" intent={intent}>
                {isApyAvailable(apy) ? (
                    <Translation
                        id="TR_EARN_STAKING_DASHBOARD_OUTDATED_PROVIDER"
                        values={{ apy: formatApyValue(apy) }}
                    />
                ) : (
                    <Translation id="TR_EARN_STAKING_DASHBOARD_OUTDATED_PROVIDER_NO_APY" />
                )}
            </Paragraph>
        </Row>
    );
};
