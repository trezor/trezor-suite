import { useEffect } from 'react';

import { Translation } from '@suite/intl';
import { ContextMessage } from '@suite/message-system';
import { EarnAnchor, useAnchor } from '@suite/router';
import { Context } from '@suite-common/message-system';
import { type DeviceKey } from '@suite-common/suite-types';
import { Button, Card, Column, Table } from '@trezor/components';
import { OutlineHighlight } from '@trezor/product-components';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';

import { EarnStakingAccountRow } from './EarnStakingAccountRow';
import { EarnStakingActivateRow } from './EarnStakingActivateRow';
import { useStakingTableData } from './hooks/useStakingTableData';
import { EarnProviderInfoBadge } from '../../providers/EarnProviderInfoBadge';
import { EarnDashboardTableHeader } from '../common/EarnDashboardTableHeader';
import { type StakingDashboardReadyPayload } from '../useReportEarnDashboardReadyEvent';

type EarnStakingTableProps = {
    deviceKey: DeviceKey | undefined;
    onReady: (payload: StakingDashboardReadyPayload) => void;
};

export const EarnStakingTable = ({ deviceKey, onReady }: EarnStakingTableProps) => {
    const { anchorRef, shouldHighlight } = useAnchor(EarnAnchor.Staking);
    const { isBelowLaptop } = useLayoutSize();
    const isCardLayout = isBelowLaptop;

    const {
        displayedAccounts,
        activateSymbols,
        isExpandable,
        isExpanded,
        toggleExpanded,
        hasAnyRewardsData,
        hasStakingPosition,
        availableStakingCount,
    } = useStakingTableData(deviceKey);

    useEffect(() => {
        onReady({ hasStakingPosition, availableStakingCount, hasShowMore: isExpandable });
    }, [onReady, hasStakingPosition, availableStakingCount, isExpandable]);

    return (
        <Column gap={16}>
            <ContextMessage context={Context.getEarnDashboard('staking')} />

            <OutlineHighlight shouldHighlight={shouldHighlight}>
                <DashboardSection
                    heading={<Translation id="TR_EARN_STAKING" />}
                    subheading={<Translation id="TR_EARN_STAKING_DASHBOARD_TEXT" />}
                    actions={
                        <Column margin={isCardLayout ? { top: 8 } : undefined}>
                            <EarnProviderInfoBadge messageId="TR_EARN_STAKING_OPERATED_BY_PROVIDERS" />
                        </Column>
                    }
                    areActionsBelowSubheading={isCardLayout}
                    ref={anchorRef}
                >
                    <Column gap={16} alignItems="center">
                        {isCardLayout ? (
                            <Column gap={8} width="100%">
                                {displayedAccounts.map(account => (
                                    <EarnStakingAccountRow
                                        account={account}
                                        key={account.key}
                                        isCardLayout
                                    />
                                ))}

                                {activateSymbols.map(symbol => (
                                    <EarnStakingActivateRow
                                        symbol={symbol}
                                        key={symbol}
                                        isCardLayout
                                        deviceKey={deviceKey}
                                    />
                                ))}
                            </Column>
                        ) : (
                            <Card paddingType="none">
                                <Table isRowHighlightedOnHover margin={{ top: 8 }}>
                                    <EarnDashboardTableHeader
                                        accountColumnTranslationId="TR_EARN_DASHBOARD_TABLE_ACCOUNT_BALANCE"
                                        showRewardsColumns={hasAnyRewardsData}
                                    />
                                    <Table.Body>
                                        {displayedAccounts.map(account => (
                                            <EarnStakingAccountRow
                                                account={account}
                                                key={account.key}
                                                isCardLayout={false}
                                            />
                                        ))}

                                        {activateSymbols.map(symbol => (
                                            <EarnStakingActivateRow
                                                symbol={symbol}
                                                key={symbol}
                                                isCardLayout={false}
                                                deviceKey={deviceKey}
                                            />
                                        ))}
                                    </Table.Body>
                                </Table>
                            </Card>
                        )}

                        {isExpandable && (
                            <Button intent="neutral" priority="secondary" onClick={toggleExpanded}>
                                <Translation id={isExpanded ? 'TR_SHOW_LESS' : 'TR_SHOW_MORE'} />
                            </Button>
                        )}
                    </Column>
                </DashboardSection>
            </OutlineHighlight>
        </Column>
    );
};
