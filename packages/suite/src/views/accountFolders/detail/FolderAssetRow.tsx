import { useState } from 'react';
import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { AccountLabel, AccountTypeBadge } from '@suite/account';
import {
    AssetFiatValue,
    AssetItemIdentity,
    AssetValue,
    UNAVAILABLE_ASSET_VALUE,
} from '@suite/assets';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { type AssetAccount } from '@suite-common/assets';
import { useFormatters } from '@suite-common/formatters';
import { selectVisibleDeviceAccountsMap } from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { asAmountUnit, toFiatCurrency } from '@suite-common/wallet-utils';
import { Box, Icon, Row, Table, Text, Tooltip, commonFocusStyles } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowElbowDownRightIcon, CaretDownIcon, CaretRightIcon, CaretUpIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { type AccountFolderAsset } from './accountFolderSelectors';

const RowButton = styled.button`
    width: 100%;
    cursor: pointer;
    text-align: left;
    border-radius: 8px;

    &[aria-expanded] {
        width: auto;
        padding: 4px 8px;
        margin-right: -8px;
        white-space: nowrap;
    }

    &[aria-expanded='true'],
    &[aria-expanded]:hover {
        background: ${({ theme }) => theme.elementFillBrandSofter};
        color: ${({ theme }) => theme.contentBrand};
    }

    &:focus-visible {
        ${commonFocusStyles}
    }
`;

type FolderAssetRowProps = {
    asset: AccountFolderAsset;
    holding?: AssetAccount;
};

export const FolderAssetRow = ({ asset, holding }: FolderAssetRowProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const [isExpanded, setIsExpanded] = useState(false);
    const accounts = useSelector(selectVisibleDeviceAccountsMap);
    const { networkSymbol, contractAddress, holders, rate } = asset;
    const hasBreakdown = !holding && holders.length > 1;
    const account = accounts.get((holding ?? holders[0]).accountKey);
    if (!account || account.failed) return null;

    const amount = holding ? asAmountUnit(new BigNumber(holding.cryptoBalance)) : asset.amount;
    const fiatBalance = holding ? toFiatCurrency({ amount, rate }) : asset.fiatBalance;
    const balance = (
        <AssetValue
            amount={amount}
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            isCompact
        />
    );
    const identity = holding ? (
        <Row gap={8} margin={{ left: 4 }}>
            <Icon as={ArrowElbowDownRightIcon} size={16} priority="secondary" />
            <TokenIcon networkSymbol={networkSymbol} size={24} />
            <AccountLabel account={account} typographyStyle="body-sm-strong" />
            <AccountTypeBadge
                accountType={account.accountType}
                path={account.path}
                networkType={account.networkType}
                shouldDisplayNormalType={account.symbol === 'btc'}
                size="small"
            />
        </Row>
    ) : (
        <AssetItemIdentity
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            showNetworkIcon
        />
    );

    const handleClick = () => {
        if (hasBreakdown) {
            setIsExpanded(expanded => !expanded);

            return;
        }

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
    };

    return (
        <>
            <Table.Row
                onClick={handleClick}
                data-testid={holding ? '@account-folder/holding' : '@account-folder/asset'}
            >
                <Table.Cell colSpan={holding ? 2 : 1}>
                    {hasBreakdown ? identity : <RowButton type="button">{identity}</RowButton>}
                </Table.Cell>
                {!holding && (
                    <Table.Cell align="end">
                        <Text intent="neutral" priority="secondary">
                            {rate && fiatBalance !== null ? (
                                <HiddenPlaceholder>
                                    <BaseCurrencyAmountFormatter
                                        value={asBaseCurrencyAmount(new BigNumber(rate))}
                                        maximumFractionDigits={rate < 1 ? 8 : 2}
                                    />
                                </HiddenPlaceholder>
                            ) : (
                                UNAVAILABLE_ASSET_VALUE
                            )}
                        </Text>
                    </Table.Cell>
                )}
                <Table.Cell align="end">
                    {hasBreakdown ? (
                        <Tooltip
                            content={
                                <Translation
                                    id="TR_ACCOUNT_COUNT"
                                    values={{ count: holders.length }}
                                />
                            }
                        >
                            <RowButton type="button" aria-expanded={isExpanded}>
                                <Row gap={4}>
                                    {balance}
                                    <Icon as={isExpanded ? CaretUpIcon : CaretDownIcon} size={16} />
                                </Row>
                            </RowButton>
                        </Tooltip>
                    ) : (
                        <Box margin={{ right: 20 }}>{balance}</Box>
                    )}
                </Table.Cell>
                <Table.Cell align="end">
                    <Row gap={12}>
                        <Text typographyStyle="body-md-strong">
                            <AssetFiatValue amount={fiatBalance} />
                        </Text>
                        <Box width={16}>
                            {!hasBreakdown && (
                                <Icon as={CaretRightIcon} size={16} priority="secondary" />
                            )}
                        </Box>
                    </Row>
                </Table.Cell>
            </Table.Row>
            {hasBreakdown &&
                isExpanded &&
                holders.map(holder => (
                    <FolderAssetRow key={holder.assetAccountKey} asset={asset} holding={holder} />
                ))}
        </>
    );
};
