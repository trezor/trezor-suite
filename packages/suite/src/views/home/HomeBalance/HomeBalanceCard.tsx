import { TotalBalanceCard, TotalBalanceHeadline } from '@suite/assets';
import { Translation } from '@suite/intl';
import { selectHomeAssetTotals } from '@suite-common/assets';

import { useDiscovery } from '#src/hooks/suite/useDiscovery';
import { useSelector } from '#src/hooks/suite/useSelector';
import { AssetAllocation } from '#src/views/accountFolders/detail/AssetAllocation';

import { HomeBalanceChange } from './HomeBalanceChange';
import { selectPortfolio } from '../portfolio/portfolioSelectors';

export const HomeBalanceCard = () => {
    const { isDiscoveryRunning } = useDiscovery();
    const { fiatValue, weekChange, weekChangePercent } = useSelector(selectHomeAssetTotals);

    const { assets, total } = useSelector(selectPortfolio);
    // The portfolio is sorted by value. A split needs at least two priced holdings.
    const showAllocation =
        !isDiscoveryRunning &&
        total !== undefined &&
        fiatValue?.eq(total) &&
        assets[1]?.fiatBalance?.gt(0);

    return (
        <TotalBalanceCard
            label={<Translation id="TR_HOME_ASSET_TOTAL_BALANCE" />}
            isLoading={isDiscoveryRunning}
            actions={
                showAllocation ? <AssetAllocation variant="home" assets={assets} /> : undefined
            }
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
