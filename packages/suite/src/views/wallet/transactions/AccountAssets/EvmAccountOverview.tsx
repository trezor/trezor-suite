import { useEffect, useMemo, useState } from 'react';

import styled from 'styled-components';

import {
    AssetTableFrame,
    TotalBalanceCard,
    TotalBalanceHeadline,
    UNAVAILABLE_ASSET_VALUE,
} from '@suite/assets';
import { Translation } from '@suite/intl';
import { Nfts } from '@suite/nfts';
import { AccountTransactionBaseAnchor, selectRouterAnchor } from '@suite/router';
import {
    getAccountListSectionKey,
    selectEvmAccountFiatBalance,
    selectHasHiddenAssets,
} from '@suite-common/assets';
import { getNetwork } from '@suite-common/wallet-config';
import {
    selectEvmAccountFailedNetworks,
    selectEvmAccountMembers,
    selectIsAccountTransactionListShown,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import {
    Banner,
    Column,
    Row,
    Table,
    Text,
    TextButton,
    commonFocusStyles,
} from '@trezor/components';

import { EvmNetworksTooltip } from '#src/components/wallet/EvmNetworksTooltip';
import { EvmOnboardingModal } from '#src/components/wallet/EvmOnboardingModal';
import { useChangeNftCollectionVisibility } from '#src/components/wallet/assets/useChangeNftCollectionVisibility';
import { useReportNftsToggle } from '#src/components/wallet/assets/useReportNftsToggle';
import { useSelector } from '#src/hooks/suite/useSelector';
import { type EvmAsset, selectEvmAccountAssets } from '#src/selectors/wallet/evmAccountAssets';
import { useAccountHeaderContext } from '#src/support/suite/AccountHeaderProvider';
import { HiddenTokensList } from '#src/views/dashboard/HiddenTokens/HiddenTokensList';
import { DropdownRow } from '#src/views/wallet/tokens/DropdownRow';

import { AccountStakingRow } from './AccountStakingRow';
import { EvmAssetRow } from './EvmAssetRow';
import { EvmHistoryPlaceholder } from './EvmHistoryPlaceholder';
import { EvmNetworkFilter } from './EvmNetworkFilter';
import { MultiAccountTransactionList } from '../TransactionList/MultiAccountTransactionList';
import { NoTransactions } from '../components/NoTransactions';

const DisclosureButton = styled.button`
    display: block;
    width: 100%;
    cursor: pointer;

    &:focus-visible {
        ${commonFocusStyles}
    }
`;

type EvmNetworkHistoryProps = {
    account: Account;
    isBumpFeeAllowed: boolean;
};

const EvmNetworkHistory = ({ account, isBumpFeeAllowed }: EvmNetworkHistoryProps) => {
    const accounts = useMemo(() => [account], [account]);
    const isHistoryShown = useSelector(state =>
        selectIsAccountTransactionListShown(state, account.key),
    );

    if (!account.empty && !isHistoryShown) return <NoTransactions account={account} />;

    return (
        <MultiAccountTransactionList
            key={account.key}
            accounts={accounts}
            symbol={account.symbol}
            isAccountShown={false}
            isBumpFeeAllowed={isBumpFeeAllowed}
            isExportable
            knownTotal={account.history.total}
            data-testid="@wallet/accounts/transaction-list"
        />
    );
};

type EvmAccountOverviewProps = {
    accountKey: AccountKey;
};

export const EvmAccountOverview = ({ accountKey }: EvmAccountOverviewProps) => {
    const { balanceSectionRef } = useAccountHeaderContext();
    const anchor = useSelector(selectRouterAnchor);
    const members = useSelector(state => selectEvmAccountMembers(state, accountKey));
    const transactionNetwork = anchor?.startsWith(`${AccountTransactionBaseAnchor}/`)
        ? members.find(member => member.key === accountKey)?.symbol
        : undefined;
    const [network, setNetwork] = useState(transactionNetwork);
    const [isZeroBalanceOpen, setIsZeroBalanceOpen] = useState(false);
    const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
    const [areHiddenTokensOpen, setAreHiddenTokensOpen] = useState(false);
    const total = useSelector(state => selectEvmAccountFiatBalance(state, accountKey));
    const { listed, zeroBalance } = useSelector(state => selectEvmAccountAssets(state, accountKey));
    const failedNetworks = useSelector(state => selectEvmAccountFailedNetworks(state, accountKey));
    const networks = members.map(member => member.symbol);
    const selectedMember = members.find(member => member.symbol === network);
    const selectedNetwork = selectedMember?.symbol;
    const historyAccount = members.length === 1 ? members[0] : selectedMember;
    const matchesNetwork = ({ section }: EvmAsset) =>
        !selectedNetwork || section.account.symbol === selectedNetwork;
    const visibleAssets = listed.filter(matchesNetwork);
    const zeroBalanceTokens = zeroBalance.filter(matchesNetwork);
    const membersWithHiddenTokens = useSelector(state =>
        members.filter(
            member =>
                (!selectedNetwork || member.symbol === selectedNetwork) &&
                selectHasHiddenAssets(state, member.key),
        ),
    );
    const reportNftsToggle = useReportNftsToggle({
        from: 'account-overview',
        networkSymbol: selectedNetwork,
    });
    const changeCollectionVisibility = useChangeNftCollectionVisibility('account-overview');

    // A notification can target a different transaction while this overview stays mounted.
    useEffect(() => {
        if (transactionNetwork) setNetwork(transactionNetwork);
    }, [anchor, transactionNetwork]);

    const renderAsset = ({ section, balance }: EvmAsset) => {
        const { account } = section;

        const key = `${account.key}:${getAccountListSectionKey(section)}`;

        return section.type === 'staking' ? (
            <AccountStakingRow
                key={key}
                accountKey={account.key}
                networkSymbol={account.symbol}
                balance={balance}
            />
        ) : (
            <EvmAssetRow
                key={key}
                account={account}
                balance={balance}
                contractAddress={section.type === 'token' ? section.token.contract : undefined}
            />
        );
    };

    return (
        <Column gap={16} alignItems="stretch" data-testid="@wallet/evm-account">
            {isOnboardingOpen && (
                <EvmOnboardingModal
                    networks={networks}
                    onClose={() => setIsOnboardingOpen(false)}
                />
            )}
            {failedNetworks.length > 0 && (
                <Banner
                    intent="warning"
                    description={
                        <Translation
                            id="TR_EVM_FAILED_NETWORKS"
                            values={{
                                networks: failedNetworks
                                    .map(symbol => getNetwork(symbol).name)
                                    .join(', '),
                            }}
                        />
                    }
                    data-testid="@wallet/evm-failed-networks"
                />
            )}
            <div ref={balanceSectionRef}>
                <TotalBalanceCard
                    label={<Translation id="TR_ACCOUNT_ASSETS_BALANCE" />}
                    labelAside={
                        <Row gap={12}>
                            <TextButton
                                size="small"
                                onClick={() => setIsOnboardingOpen(true)}
                                data-testid="@wallet/evm-account/how-it-works"
                            >
                                <Translation id="TR_EVM_TIP_ACTION" />
                            </TextButton>
                            <EvmNetworksTooltip networks={networks} isInline>
                                <Translation
                                    id="TR_EVM_NETWORK_COUNT"
                                    values={{ count: networks.length }}
                                />
                            </EvmNetworksTooltip>
                        </Row>
                    }
                    isStretched
                >
                    <TotalBalanceHeadline
                        fiatValue={total.fiatValue ?? undefined}
                        isApproximate={total.isApproximate}
                        fallback={UNAVAILABLE_ASSET_VALUE}
                        data-testid="@wallet/account-assets/fiat-amount"
                    />
                </TotalBalanceCard>
            </div>
            <AssetTableFrame
                assetHeader={
                    networks.length > 1 ? (
                        <EvmNetworkFilter
                            networks={networks}
                            selectedNetwork={selectedNetwork}
                            onChange={setNetwork}
                        />
                    ) : (
                        <Translation id="TR_ASSET" />
                    )
                }
                data-testid="@wallet/account-assets/table"
            >
                {visibleAssets.map(renderAsset)}
                {visibleAssets.length === 0 &&
                    !zeroBalanceTokens.length &&
                    !membersWithHiddenTokens.length && (
                        <Table.Row>
                            <Table.Cell colSpan={3} align="center">
                                <Text
                                    typographyStyle="body-sm"
                                    intent="neutral"
                                    priority="secondary"
                                >
                                    <Translation id="TR_EVM_NO_ASSETS" />
                                </Text>
                            </Table.Cell>
                        </Table.Row>
                    )}
                {zeroBalanceTokens.length > 0 && (
                    <Table.Row
                        onClick={() => setIsZeroBalanceOpen(!isZeroBalanceOpen)}
                        data-testid="@wallet/account-assets/zero-balance"
                    >
                        <Table.Cell colSpan={3}>
                            <DisclosureButton type="button" aria-expanded={isZeroBalanceOpen}>
                                <DropdownRow
                                    isActive={isZeroBalanceOpen}
                                    text="ZERO_BALANCE_TOKENS"
                                    typographyStyle="body-sm"
                                    intent="neutral"
                                    priority="secondary"
                                />
                            </DisclosureButton>
                        </Table.Cell>
                    </Table.Row>
                )}
                {isZeroBalanceOpen && zeroBalanceTokens.map(renderAsset)}
                {membersWithHiddenTokens.length > 0 && (
                    <Table.Row
                        onClick={() => setAreHiddenTokensOpen(!areHiddenTokensOpen)}
                        data-testid="@wallet/evm-hidden-tokens"
                    >
                        <Table.Cell colSpan={3}>
                            <DisclosureButton type="button" aria-expanded={areHiddenTokensOpen}>
                                <DropdownRow
                                    isActive={areHiddenTokensOpen}
                                    text="TR_HIDDEN_TOKENS"
                                    typographyStyle="body-sm"
                                />
                            </DisclosureButton>
                        </Table.Cell>
                    </Table.Row>
                )}
            </AssetTableFrame>
            {areHiddenTokensOpen &&
                membersWithHiddenTokens.map(member => (
                    <HiddenTokensList key={member.key} accountKey={member.key} />
                ))}
            <Nfts
                key={selectedNetwork}
                scope={selectedMember?.key ?? members}
                onToggle={reportNftsToggle}
                onVisibilityChange={changeCollectionVisibility}
            />
            {historyAccount ? (
                <EvmNetworkHistory
                    account={historyAccount}
                    isBumpFeeAllowed={historyAccount.key === accountKey}
                />
            ) : (
                <EvmHistoryPlaceholder networks={networks} onNetworkChange={setNetwork} />
            )}
        </Column>
    );
};
