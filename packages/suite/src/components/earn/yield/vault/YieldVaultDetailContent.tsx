import { type DeviceKey } from '@suite-common/suite-types';
import { Column } from '@trezor/components';

import { YieldVaultDetailBalanceCard } from './YieldVaultDetailBalanceCard';
import { YieldVaultDetailBanners } from './YieldVaultDetailBanners';
import { YieldVaultDetailInfoCard } from './YieldVaultDetailInfoCard';
import { YieldVaultDetailTransactions } from './YieldVaultDetailTransactions';
import { YieldVaultDetailProvider, type YieldVaultFlowData } from './useYieldVaultDetail';

type YieldVaultDetailContentProps = {
    yieldFlowData: YieldVaultFlowData;
    deviceKey: DeviceKey | undefined;
};

export const YieldVaultDetailContent = ({
    yieldFlowData,
    deviceKey,
}: YieldVaultDetailContentProps) => (
    <YieldVaultDetailProvider yieldFlowData={yieldFlowData} deviceKey={deviceKey}>
        <Column gap={48} alignItems="stretch">
            <Column width="100%" maxWidth={480} gap={16} margin={{ horizontal: 'auto' }}>
                <YieldVaultDetailBanners />
                <YieldVaultDetailBalanceCard deviceKey={deviceKey} />
                <YieldVaultDetailInfoCard />
            </Column>

            <YieldVaultDetailTransactions />
        </Column>
    </YieldVaultDetailProvider>
);
