import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type RouterRootState, selectRouterParams } from '@suite/router';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectEnabledSupportedNetworks } from '@suite-common/wallet-core';
import { Button, Column, Row, Text, TextButton } from '@trezor/components';

import { AccountAllocation } from './AccountAllocation';
import { AccountMonthlyFlow } from './AccountMonthlyFlow';
import { AssetSortControl } from './AssetSortControl';
import { EmptyAccountGuide } from './EmptyAccountGuide';
import { ActionButtons } from '../actions/ActionButtons';
import { BalanceSummary } from '../common/BalanceSummary';
import { MultichainAccountTile } from '../common/MultichainAccountTile';
import { MultichainAssetList } from '../common/MultichainAssetList';
import { SectionHeading } from '../common/SectionHeading';
import { RecentTransactions } from '../history/RecentTransactions';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import {
    getMultichainAccountId,
    sortMultichainAssetsByNetwork,
} from '../multichainAccounts/multichainAccountUtils';
import { useNorthStarNavigation } from '../navigation/useNorthStarNavigation';
import { useSidePanel } from '../sidePanel/useSidePanel';
import { selectAssetSort } from '../state/northStarSlice';
import { BalanceStatusNote } from '../status/BalanceStatusNote';
import { NotInWalletState } from '../status/NotInWalletState';
import { PageLoadingState } from '../status/PageLoadingState';
import { WalletStatusLines } from '../status/WalletStatusLines';
import { useWalletStatus } from '../status/useWalletStatus';

const ACTIVITY_LIMIT = 6;

/** One multi-chain account: its balance, the four actions, every asset and the latest activity. */
export const NorthStarAccountPage = () => {
    const params = useSelector((state: RouterRootState) => selectRouterParams(state));
    const deviceState = useSelector(selectDeviceStaticSessionId);
    const accountNumber =
        params !== undefined && 'accountNumber' in params ? params.accountNumber : undefined;
    const multichainAccountId =
        deviceState === null || typeof accountNumber !== 'number'
            ? undefined
            : getMultichainAccountId(deviceState, accountNumber - 1);
    const account = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );
    const status = useWalletStatus({ multichainAccountId });
    const assetSort = useSelector(selectAssetSort);
    const networkOrder = useSelector(selectEnabledSupportedNetworks);
    const { openSidePanel } = useSidePanel();
    const { openHistoryForAccount } = useNorthStarNavigation();

    // An account that is not there yet may simply not have been loaded yet.
    if (account === undefined && status.isDiscoveryRunning) {
        return <PageLoadingState />;
    }

    if (account === undefined || account.isArchived) {
        return <NotInWalletState subject="account" />;
    }

    const isEmpty = account.assets.length === 0;
    // The account's own list is by value already.
    const assets =
        assetSort === 'network'
            ? sortMultichainAssetsByNetwork(account.assets, networkOrder)
            : account.assets;

    return (
        <Column gap={32} alignItems="stretch" data-testid="@north-star/account-page">
            <WalletStatusLines multichainAccountId={account.id} />
            <Row justifyContent="space-between" gap={16} alignItems="flex-start">
                <Row gap={16} minWidth={0}>
                    <MultichainAccountTile icon={account.icon} colour={account.colour} size={48} />
                    <Column alignItems="flex-start" minWidth={0}>
                        <Text
                            as="h1"
                            typographyStyle="headline-sm"
                            margin={{ top: 0, bottom: 0 }}
                            ellipsisLineCount={1}
                        >
                            {account.name}
                        </Text>
                        <Text typographyStyle="body-sm" color="contentSecondary">
                            <Translation
                                id="TR_NS_ASSET_COUNT"
                                values={{ count: account.assets.length }}
                            />
                        </Text>
                    </Column>
                </Row>
                <Button
                    size="small"
                    intent="neutral"
                    priority="secondary"
                    onClick={() =>
                        openSidePanel({ kind: 'account-details', multichainAccountId: account.id })
                    }
                    data-testid="@north-star/account-page/details"
                >
                    <Translation id="TR_NS_ACCOUNT_DETAILS" />
                </Button>
            </Row>
            <Column gap={24} alignItems="flex-start">
                <BalanceSummary
                    label={<Translation id="TR_NS_ACCOUNT_BALANCE" />}
                    fiatValue={account.totals.fiatValue}
                    weekChange={account.totals.weekChange}
                    weekChangePercent={account.totals.weekChangePercent}
                    note={<BalanceStatusNote status={status} />}
                    data-testid="@north-star/account-page/balance"
                />
                <ActionButtons multichainAccountId={account.id} />
            </Column>
            {isEmpty ? (
                <EmptyAccountGuide multichainAccountId={account.id} />
            ) : (
                <>
                    <AccountAllocation multichainAccountId={account.id} />
                    <Column gap={8} alignItems="stretch">
                        <SectionHeading
                            count={account.assets.length}
                            action={account.assets.length > 1 ? <AssetSortControl /> : undefined}
                        >
                            <Translation id="TR_NS_ASSETS" />
                        </SectionHeading>
                        {/* The account's full list. A long one is rendered in parts. */}
                        <MultichainAssetList
                            key={account.id}
                            assetKeys={assets.map(({ key }) => key)}
                        />
                    </Column>
                    <Column gap={8} alignItems="stretch">
                        <SectionHeading
                            action={
                                <TextButton
                                    onClick={() => openHistoryForAccount(account.id)}
                                    data-testid="@north-star/account-page/see-all"
                                >
                                    <Translation id="TR_NS_SEE_ALL" />
                                </TextButton>
                            }
                        >
                            <Translation id="TR_NS_ACTIVITY" />
                        </SectionHeading>
                        <AccountMonthlyFlow
                            key={`month|${account.accountKeys.join('|')}`}
                            accountKeys={account.accountKeys}
                            perPage={ACTIVITY_LIMIT}
                        />
                        <RecentTransactions
                            key={account.accountKeys.join('|')}
                            accountKeys={account.accountKeys}
                            limit={ACTIVITY_LIMIT}
                        />
                    </Column>
                </>
            )}
        </Column>
    );
};
