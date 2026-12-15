import { TotalBalanceCard, TotalBalanceHeadline } from '@suite/assets';
import { Translation } from '@suite/intl';
import { selectHomeAssetTotals } from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';

import { useDiscovery } from '#src/hooks/suite/useDiscovery';
import { useSelector } from '#src/hooks/suite/useSelector';

import { HomeBalanceChange } from './HomeBalanceChange';

type HomeBalanceCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const HomeBalanceCard = ({ deviceKey }: HomeBalanceCardProps) => {
    const { isDiscoveryRunning } = useDiscovery();
    const { fiatValue, weekChange, weekChangePercent } = useSelector(state =>
        selectHomeAssetTotals(state, deviceKey),
    );

    return (
        <TotalBalanceCard
            label={<Translation id="TR_HOME_ASSET_TOTAL_BALANCE" />}
            isLoading={isDiscoveryRunning}
        >
            <TotalBalanceHeadline
                fiatValue={fiatValue}
                data-testid="@dashboard/home-asset/fiat-amount"
            />
            {weekChange !== undefined && (
                <HomeBalanceChange
                    period={<Translation id="TR_HOME_ASSET_WEEK_PERIOD" />}
                    change={weekChange}
                    changePercent={weekChangePercent}
                    data-testid="@dashboard/home-asset/week-change"
                />
            )}
        </TotalBalanceCard>
    );
};
