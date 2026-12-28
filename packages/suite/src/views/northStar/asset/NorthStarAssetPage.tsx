import { useState } from 'react';
import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { type RouterRootState, selectRouterParams } from '@suite/router';
import { toTokenAddress } from '@suite-common/tokens';
import {
    type AccountsRootState,
    getWalletAssetKey,
    selectAccounts,
} from '@suite-common/wallet-core';
import { Column } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

import { AssetDetailEarn } from '#src/views/home/AssetDetail/AssetDetailEarn';

import { AssetAddressTypeTabs } from './AssetAddressTypeTabs';
import { AssetBalanceCard } from './AssetBalanceCard';
import { AssetHolderRow } from './AssetHolderRow';
import { AssetPageHeader } from './AssetPageHeader';
import { AssetPrice } from './AssetPrice';
import { AssetPriceChartCard } from './AssetPriceChartCard';
import { AssetSideCards } from './AssetSideCards';
import { findAssetHolders, getAccountTypeBalance, sumAssetHolders } from './assetPageUtils';
import { ActionButtons } from '../actions/ActionButtons';
import { SectionHeading } from '../common/SectionHeading';
import { RecentTransactions } from '../history/RecentTransactions';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';
import { useNorthStarNavigation } from '../navigation/useNorthStarNavigation';
import { useSidePanel } from '../sidePanel/useSidePanel';
import { NotInWalletState } from '../status/NotInWalletState';
import { PageLoadingState } from '../status/PageLoadingState';
import { WalletStatusLines } from '../status/WalletStatusLines';
import { useWalletStatus } from '../status/useWalletStatus';

const ACTIVITY_LIMIT = 12;

const Layout = styled.div`
    display: flex;
    gap: 24px;
    align-items: flex-start;
`;

const Main = styled.div`
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 32px;
    min-width: 0;
`;

/**
 * One asset on one network. Reached from an account it is about the asset in that account; reached
 * from search for an asset several accounts hold, it is about all of them.
 */
export const NorthStarAssetPage = () => {
    const params = useSelector((state: RouterRootState) => selectRouterParams(state));
    const multichainAccounts = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccounts(state),
    );
    const networkAccounts = useSelector((state: AccountsRootState) => selectAccounts(state));
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    // The Bitcoin address type the page is narrowed to. It is not part of the address, so
    // changing it never adds a Back step.
    const [accountType, setAccountType] = useState<string | undefined>(undefined);
    const { openAccount, openAccountAsset } = useNorthStarNavigation();
    const { openSidePanel } = useSidePanel();

    const networkSymbol = params !== undefined && 'symbol' in params ? params.symbol : undefined;
    const status = useWalletStatus({ networkSymbol });

    if (networkSymbol === undefined) {
        return <NotInWalletState subject="asset" />;
    }

    const routedContract =
        params !== undefined && 'contractAddress' in params ? params.contractAddress : undefined;
    const contractAddress =
        routedContract === undefined ? undefined : toTokenAddress(routedContract);
    const accountNumber =
        params !== undefined && 'accountNumber' in params ? params.accountNumber : undefined;

    const allHolders = findAssetHolders({ multichainAccounts, networkSymbol, contractAddress });
    const scopedAccount = multichainAccounts.find(({ number }) => number === accountNumber);
    const isScoped = scopedAccount !== undefined;
    const holders = isScoped
        ? allHolders.filter(({ account }) => account.id === scopedAccount.id)
        : allHolders;
    const otherHolders = isScoped
        ? allHolders.filter(({ account }) => account.id !== scopedAccount.id)
        : [];

    // What is not there yet may simply not have been loaded yet.
    if (
        status.isDiscoveryRunning &&
        (holders.length === 0 || (accountNumber !== undefined && !isScoped))
    ) {
        return <PageLoadingState />;
    }

    if (accountNumber !== undefined && !isScoped) {
        return <NotInWalletState subject="account" />;
    }

    // An old link, or an asset of another wallet: no listed account has it.
    if (holders.length === 0) {
        return <NotInWalletState subject="asset" />;
    }

    const accountKeys = holders.flatMap(({ asset }) => asset.accountKeys);
    const assetAccounts = networkAccounts.filter(({ key }) => accountKeys.includes(key));
    const isAddressTypeChoiceShown =
        isScoped && contractAddress === undefined && assetAccounts.length > 1;
    const shownAccounts =
        accountType === undefined
            ? assetAccounts
            : assetAccounts.filter(account => account.accountType === accountType);
    const total = sumAssetHolders(holders);
    const balance =
        accountType === undefined
            ? total
            : {
                  amount: getAccountTypeBalance({
                      accounts: networkAccounts,
                      accountKeys,
                      accountType,
                  }),
                  // The address type's share of the fiat value follows its share of the amount.
                  fiatValue:
                      total.fiatValue === undefined || total.amount.isZero()
                          ? undefined
                          : total.fiatValue
                                .times(
                                    getAccountTypeBalance({
                                        accounts: networkAccounts,
                                        accountKeys,
                                        accountType,
                                    }),
                                )
                                .div(total.amount),
              };
    const hasPrice = holders.some(({ asset }) => asset.fiatValue !== undefined);
    const [scopedHolder] = holders;
    // Swap starts from the network account that holds the most of the asset.
    const [swapAccount] = shownAccounts;
    const isSwapShown = hasPrice && swapAccount !== undefined && !isRegionRestricted;
    const walletAssetKey =
        swapAccount === undefined
            ? undefined
            : getWalletAssetKey({
                  deviceState: swapAccount.deviceState,
                  networkSymbol,
                  contractAddress,
              });

    return (
        <Layout data-testid="@north-star/asset-page">
            <Main>
                <WalletStatusLines
                    multichainAccountId={scopedAccount?.id}
                    networkSymbol={networkSymbol}
                />
                <AssetPageHeader
                    networkSymbol={networkSymbol}
                    contractAddress={contractAddress}
                    accountName={scopedAccount?.name}
                    onAccountClick={
                        scopedAccount === undefined
                            ? undefined
                            : () => openAccount(scopedAccount.id)
                    }
                    onDetailsClick={
                        isScoped && scopedHolder !== undefined
                            ? () =>
                                  openSidePanel({
                                      kind: 'asset-details',
                                      multichainAssetKey: scopedHolder.asset.key,
                                  })
                            : undefined
                    }
                />
                <Column gap={24} alignItems="flex-start">
                    <AssetPrice networkSymbol={networkSymbol} contractAddress={contractAddress} />
                    <ActionButtons
                        multichainAccountId={scopedAccount?.id}
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                        accountType={accountType}
                        tradeAccountKey={swapAccount?.key}
                        isTradeHidden={!hasPrice}
                    />
                </Column>
                {hasPrice && (
                    <AssetPriceChartCard
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                    />
                )}
                {/* The address types sit with the balance they filter. */}
                <Column gap={12} alignItems="stretch">
                    {isAddressTypeChoiceShown && (
                        <AssetAddressTypeTabs
                            accounts={assetAccounts}
                            selectedAccountType={accountType}
                            onSelect={setAccountType}
                        />
                    )}
                    <AssetBalanceCard
                        label={
                            scopedAccount === undefined ? (
                                <Translation
                                    id="TR_NS_YOUR_BALANCE"
                                    values={{ count: holders.length }}
                                />
                            ) : (
                                <Translation
                                    id="TR_NS_IN_ACCOUNT"
                                    values={{ account: scopedAccount.name }}
                                />
                            )
                        }
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                        amount={balance.amount}
                        fiatValue={balance.fiatValue}
                    />
                </Column>
                {walletAssetKey !== undefined && <AssetDetailEarn assetKey={walletAssetKey} />}
                {(isScoped ? otherHolders : holders).length > 0 && (
                    <Column gap={8} alignItems="stretch">
                        <SectionHeading>
                            <Translation
                                id={
                                    isScoped
                                        ? 'TR_NS_ALSO_IN_OTHER_ACCOUNTS'
                                        : 'TR_NS_IN_YOUR_ACCOUNTS'
                                }
                            />
                        </SectionHeading>
                        {(isScoped ? otherHolders : holders).map(holder => (
                            <AssetHolderRow
                                key={holder.account.id}
                                holder={holder}
                                share={
                                    isScoped || total.amount.isZero()
                                        ? undefined
                                        : new BigNumber(holder.asset.amount).div(total.amount)
                                }
                                onClick={() =>
                                    openAccountAsset({
                                        multichainAccountId: holder.account.id,
                                        networkSymbol,
                                        contractAddress,
                                    })
                                }
                            />
                        ))}
                    </Column>
                )}
                {shownAccounts.length > 0 && (
                    <Column gap={8} alignItems="stretch">
                        <SectionHeading>
                            <Translation id="TR_NS_ACTIVITY" />
                        </SectionHeading>
                        <RecentTransactions
                            key={shownAccounts.map(({ key }) => key).join('|')}
                            accountKeys={shownAccounts.map(({ key }) => key)}
                            contractAddress={contractAddress}
                            limit={ACTIVITY_LIMIT}
                            isAccountNamed={!isScoped && holders.length > 1}
                        />
                    </Column>
                )}
            </Main>
            {isSwapShown && <AssetSideCards account={swapAccount} />}
        </Layout>
    );
};
