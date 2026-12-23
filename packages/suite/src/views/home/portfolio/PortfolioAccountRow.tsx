import { useSelector } from 'react-redux';

import { AccountLabel } from '@suite/account';
import { AssetItemBalance, AssetSymbol, UNAVAILABLE_ASSET_VALUE } from '@suite/assets';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { type AssetAccount, type AssetTableState } from '@suite-common/assets';
import { selectVisibleDeviceAccountsMap } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { asAmountUnit, toFiatCurrency } from '@suite-common/wallet-utils';
import { Icon, Row, Table, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowElbowDownRightIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { FolderIcon } from '#src/views/accountFolders/FolderIcon';
import { selectAccountFolderAssets } from '#src/views/accountFolders/detail/accountFolderSelectors';

import { PortfolioRowLink } from './PortfolioRowLink';
import { PortfolioValue } from './PortfolioValue';
import {
    type PortfolioState,
    selectAccountLocations,
    selectPortfolioAsset,
} from './portfolioSelectors';

type PortfolioAccountRowProps = {
    accountKey: AccountKey;
    isNested?: boolean;
    holding?: AssetAccount;
};

export const PortfolioAccountRow = ({
    accountKey,
    isNested,
    holding,
}: PortfolioAccountRowProps) => {
    const { dispatch } = useServices(injectDispatch);
    const account = useSelector(selectVisibleDeviceAccountsMap).get(accountKey);
    const location = useSelector(selectAccountLocations).get(accountKey);
    const folder = location === 'hidden' ? undefined : location;
    const summary = useSelector((state: AssetTableState) =>
        selectAccountFolderAssets(state, accountKey),
    );
    const rate = useSelector(
        (state: PortfolioState) => holding && selectPortfolioAsset(state, holding.assetKey)?.rate,
    );
    if (!account) return null;

    const openAccount = () =>
        dispatch(
            gotoThunk({
                routeName: 'wallet-index',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );

    const tokens = summary.assets.slice(0, 3);

    return (
        <Table.Row onClick={openAccount} data-testid="@dashboard/portfolio/account">
            <Table.Cell colSpan={holding ? 2 : 1}>
                <PortfolioRowLink type="button">
                    <Row gap={8} minWidth={0}>
                        {isNested && (
                            <Icon as={ArrowElbowDownRightIcon} size={16} priority="secondary" />
                        )}
                        <TokenIcon networkSymbol={account.symbol} size={isNested ? 24 : 32} />
                        <AccountLabel
                            account={account}
                            showAccountTypeBadge
                            accountTypeBadgeSize="small"
                        />
                        {holding && folder && (
                            <Row gap={4} minWidth={0}>
                                <FolderIcon folder={folder} size={16} />
                                <Text
                                    typographyStyle="body-sm"
                                    priority="secondary"
                                    ellipsisLineCount={1}
                                >
                                    {folder.name}
                                </Text>
                            </Row>
                        )}
                        {holding && location === 'hidden' && (
                            <Text typographyStyle="body-sm" priority="secondary">
                                <Translation id="TR_HIDDEN" />
                            </Text>
                        )}
                    </Row>
                </PortfolioRowLink>
            </Table.Cell>
            {holding ? (
                <Table.Cell align="end">
                    <AssetItemBalance
                        networkSymbol={holding.networkSymbol}
                        contractAddress={holding.contractAddress}
                        balance={{
                            cryptoAmount: holding.cryptoBalance,
                            fiatAmount: toFiatCurrency({
                                amount: asAmountUnit(new BigNumber(holding.cryptoBalance)),
                                rate,
                            }),
                        }}
                    />
                </Table.Cell>
            ) : (
                <>
                    <Table.Cell>
                        <Text typographyStyle="body-sm" priority="secondary" ellipsisLineCount={1}>
                            {tokens.length === 0 && UNAVAILABLE_ASSET_VALUE}
                            {tokens.map(({ assetKey, networkSymbol, contractAddress }, index) => (
                                <span key={assetKey}>
                                    {index > 0 && ' · '}
                                    <AssetSymbol
                                        networkSymbol={networkSymbol}
                                        contractAddress={contractAddress}
                                        isTruncated
                                    />
                                </span>
                            ))}
                            {summary.assets.length > tokens.length &&
                                ` +${summary.assets.length - tokens.length}`}
                        </Text>
                    </Table.Cell>
                    <PortfolioValue
                        total={summary.total}
                        isApproximate={summary.isApproximate}
                        hasDetail
                    />
                </>
            )}
        </Table.Row>
    );
};
