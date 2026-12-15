import { useState } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { AssetTableExpandRow, AssetTableFrame } from '@suite/assets';
import { gotoThunk } from '@suite/router';
import {
    ASSET_TABLE_ROW_LIMIT,
    getAccountListSectionKey,
    selectAccountAssetOverview,
    selectAccountSmallBalances,
    selectAreAssetTableSmallBalancesDisplayed,
} from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectAccountByKey, selectAreTokensSupportedByAccount } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { Table } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { AssetTableFilterHeader } from '#src/components/wallet/assets/AssetTableFilter';
import {
    type AssetTableContext,
    useAssetTableFolding,
} from '#src/components/wallet/assets/useAssetTableFolding';
import { useSelector } from '#src/hooks/suite/useSelector';
import { DropdownRow } from '#src/views/wallet/tokens/DropdownRow';

import { AccountAssetSectionRow } from './AccountAssetSectionRow';

type AccountAssetTableProps = {
    accountKey: AccountKey;
    deviceKey: DeviceKey | undefined;
};

export const AccountAssetTable = ({ accountKey, deviceKey }: AccountAssetTableProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const [isZeroBalanceOpen, setIsZeroBalanceOpen] = useState(false);
    const account = useSelector(state => selectAccountByKey(state, accountKey));
    const context: AssetTableContext = { from: 'account-overview', networkSymbol: account?.symbol };
    const hasTokens = useSelector(state => selectAreTokensSupportedByAccount(state, accountKey));
    const { listedSections, zeroBalanceSections } = useSelector(state =>
        selectAccountAssetOverview(state, accountKey),
    );
    const smallBalances = useSelector(state =>
        selectAccountSmallBalances(state, accountKey, deviceKey),
    );
    const areSmallBalancesShown = useSelector(selectAreAssetTableSmallBalancesDisplayed);
    const rows = areSmallBalancesShown
        ? listedSections
        : listedSections.filter(
              section => !smallBalances.keys.has(getAccountListSectionKey(section)),
          );
    const isFoldable = rows.length > ASSET_TABLE_ROW_LIMIT || zeroBalanceSections.length > 0;
    const { isExpanded, rowLimit, toggleExpanded, changeSmallBalancesInMenu } =
        useAssetTableFolding({ isFoldable, context });
    const shownRows = rowLimit === undefined ? rows : rows.slice(0, rowLimit);
    const isZeroBalanceGroupShown = zeroBalanceSections.length > 0 && isExpanded;

    const toggleFolding = () => {
        setIsZeroBalanceOpen(false);
        toggleExpanded();
    };

    const toggleZeroBalance = () => {
        analytics.report({
            type: events.dashboardAssetTableEvent.name,
            payload: {
                action: isZeroBalanceOpen ? 'collapse-zero-balance' : 'expand-zero-balance',
                ...context,
            },
        });
        setIsZeroBalanceOpen(!isZeroBalanceOpen);
    };

    // The account's own hidden tokens, so the list stays scoped to it and Back returns here.
    const openHiddenTokens = () => {
        analytics.report({
            type: events.navigateFlowEvent.name,
            payload: { action: 'navigate', type: 'hidden-tokens', from: 'account-overview' },
        });
        dispatch(gotoThunk({ routeName: 'wallet-tokens-hidden', preserveParams: true }));
    };

    const openInactiveTokens = () =>
        dispatch(gotoThunk({ routeName: 'wallet-tokens-inactive', preserveParams: true }));

    if (account === null || account.empty) {
        return null;
    }

    return (
        <AssetTableFrame
            assetHeader={
                <AssetTableFilterHeader
                    areSmallBalancesShown={areSmallBalancesShown}
                    smallBalances={smallBalances.summary}
                    onSmallBalancesChange={changeSmallBalancesInMenu}
                    onOpenHiddenTokens={hasTokens ? openHiddenTokens : undefined}
                    onOpenInactiveTokens={
                        account.networkType === 'stellar' ? openInactiveTokens : undefined
                    }
                />
            }
            data-testid="@wallet/account-assets/table"
        >
            {shownRows.map(section => (
                <AccountAssetSectionRow key={getAccountListSectionKey(section)} section={section} />
            ))}
            {isZeroBalanceGroupShown && (
                <Table.Row
                    onClick={toggleZeroBalance}
                    data-testid="@wallet/account-assets/zero-balance"
                >
                    <Table.Cell colSpan={3}>
                        <DropdownRow
                            isActive={isZeroBalanceOpen}
                            text="ZERO_BALANCE_TOKENS"
                            typographyStyle="body-sm"
                            intent="neutral"
                            priority="secondary"
                        />
                    </Table.Cell>
                </Table.Row>
            )}
            {isZeroBalanceGroupShown &&
                isZeroBalanceOpen &&
                zeroBalanceSections.map(section => (
                    <AccountAssetSectionRow
                        key={getAccountListSectionKey(section)}
                        section={section}
                    />
                ))}
            {isFoldable && <AssetTableExpandRow isExpanded={isExpanded} onToggle={toggleFolding} />}
        </AssetTableFrame>
    );
};
