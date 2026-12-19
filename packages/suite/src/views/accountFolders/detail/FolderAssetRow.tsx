import { useState } from 'react';
import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { AccountLabel } from '@suite/account';
import { AssetFiatValue, AssetItemIdentity, AssetValue } from '@suite/assets';
import { gotoThunk } from '@suite/router';
import { type AssetAccount } from '@suite-common/assets';
import { selectVisibleDeviceAccountsMap } from '@suite-common/wallet-core';
import { asAmountUnit, toFiatCurrency } from '@suite-common/wallet-utils';
import { Icon, Row, Table, commonFocusStyles } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretDownIcon, CaretRightIcon, CaretUpIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { type AccountFolderAsset } from './accountFolderSelectors';

const RowButton = styled.button`
    width: 100%;
    cursor: pointer;
    text-align: left;
    border-radius: 8px;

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
    const [isExpanded, setIsExpanded] = useState(true);
    const accounts = useSelector(selectVisibleDeviceAccountsMap);
    const { networkSymbol, contractAddress, holders, rate } = asset;
    const hasBreakdown = !holding && holders.length > 1;
    const account = accounts.get((holding ?? holders[0]).accountKey);
    if (!account || account.failed) return null;

    const amount = holding ? asAmountUnit(new BigNumber(holding.cryptoBalance)) : asset.amount;
    const fiatBalance = holding ? toFiatCurrency({ amount, rate }) : asset.fiatBalance;
    const toggleIcon = isExpanded ? CaretUpIcon : CaretDownIcon;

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
                <Table.Cell>
                    <RowButton type="button" aria-expanded={hasBreakdown ? isExpanded : undefined}>
                        {holding ? (
                            <Row gap={8} margin={{ left: 24 }}>
                                <TokenIcon networkSymbol={networkSymbol} size={24} />
                                <AccountLabel
                                    account={account}
                                    showAccountTypeBadge
                                    accountTypeBadgeSize="small"
                                />
                            </Row>
                        ) : (
                            <AssetItemIdentity
                                networkSymbol={networkSymbol}
                                contractAddress={contractAddress}
                                showNetworkIcon
                            />
                        )}
                    </RowButton>
                </Table.Cell>
                <Table.Cell align="end">
                    <AssetValue
                        amount={amount}
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                        isCompact
                    />
                </Table.Cell>
                <Table.Cell align="end">
                    <Row gap={12}>
                        <AssetFiatValue amount={fiatBalance} />
                        <Icon
                            as={hasBreakdown ? toggleIcon : CaretRightIcon}
                            size={16}
                            priority="secondary"
                        />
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
