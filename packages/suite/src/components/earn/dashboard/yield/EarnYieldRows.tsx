import { type DeviceKey } from '@suite-common/suite-types';
import { Table } from '@trezor/components';

import { EarnYieldAccountOpportunity } from './EarnYieldAccountOpportunity';
import { EarnYieldInactiveVaultOpportunity } from './EarnYieldInactiveVaultOpportunity';
import { type YieldAccountOpportunity, type YieldInactiveVaultOpportunity } from './types';

type EarnYieldRowsProps = {
    accountOpportunities: YieldAccountOpportunity[];
    inactiveVaultOpportunities: YieldInactiveVaultOpportunity[];
    isCardLayout: boolean;
    deviceKey: DeviceKey | undefined;
};

export const EarnYieldRows = ({
    accountOpportunities,
    inactiveVaultOpportunities,
    isCardLayout,
    deviceKey,
}: EarnYieldRowsProps) => {
    const rows = (
        <>
            {accountOpportunities.map(opportunity => (
                <EarnYieldAccountOpportunity
                    key={opportunity.key}
                    opportunity={opportunity}
                    isCardLayout={isCardLayout}
                    deviceKey={deviceKey}
                />
            ))}

            {inactiveVaultOpportunities.map(opportunity => (
                <EarnYieldInactiveVaultOpportunity
                    key={opportunity.key}
                    opportunity={opportunity}
                    isCardLayout={isCardLayout}
                    deviceKey={deviceKey}
                />
            ))}
        </>
    );

    if (isCardLayout) return rows;

    return <Table.Body>{rows}</Table.Body>;
};
