import { useEffect, useState } from 'react';

import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { type TokenInfo, type TokenManagementAction } from '@suite-common/token-definitions';
import { tradingThunks } from '@suite-common/trading';
import { type Network } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { Card, Paragraph, Table } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { TokenRow } from './TokenRow';
import type { TokensTableType } from './types';
import { DropdownRow } from '../../DropdownRow';

const NoSearchResults = () => (
    <Paragraph margin={{ top: 32, bottom: 32 }} align="center">
        <Translation id="TR_NO_SEARCH_RESULTS" />
    </Paragraph>
);

export const NoSearchResultsWrapped = () => (
    <Card paddingType="none" overflow="hidden">
        <NoSearchResults />
    </Card>
);

interface TokensTableProps {
    type?: TokensTableType;
    account: Account;
    tokensWithBalance: TokenInfo[];
    tokensWithoutBalance: TokenInfo[];
    network: Network;
    tokenStatusType: TokenManagementAction;
    hideRates?: boolean;
    searchQuery?: string;
    isUnverifiedTable?: boolean;
    yieldOpportunities?: YieldDtoV2[];
}

export const TokensTable = ({
    type = 'default',
    account,
    tokensWithBalance,
    tokensWithoutBalance,
    network,
    tokenStatusType,
    hideRates,
    searchQuery,
    isUnverifiedTable,
    yieldOpportunities,
}: TokensTableProps) => {
    const { dispatch } = useServices(injectDispatch);
    const [isZeroBalanceOpen, setIsZeroBalanceOpen] = useState(false);
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    useEffect(() => {
        if (isRegionRestricted) return;

        // The token actions read only the coin info.
        dispatch(tradingThunks.loadInitialDataThunk({ activeSection: 'buy', catalogs: ['info'] }));
    }, [dispatch, isRegionRestricted]);

    return (
        <Card paddingType="none">
            {tokensWithBalance.length === 0 && tokensWithoutBalance.length === 0 && searchQuery ? (
                <NoSearchResults />
            ) : (
                <Table
                    margin={{ top: 8 }}
                    colWidths={[
                        { minWidth: '200px', maxWidth: '250px' },
                        { minWidth: '140px', maxWidth: '250px' }, // due to HiddenPlaceholder - it changes content width when hovered
                    ]}
                    isRowHighlightedOnHover
                >
                    <Table.Header>
                        <Table.Row>
                            <Table.Cell>
                                <Translation id="TR_TOKEN" />
                            </Table.Cell>
                            <Table.Cell colSpan={hideRates ? 2 : 1}>
                                <Translation id="TR_VALUES" />
                            </Table.Cell>
                            {!hideRates && (
                                <>
                                    <Table.Cell align="end">
                                        <Translation id="TR_EXCHANGE_RATE" />
                                    </Table.Cell>
                                    {type !== 'defi' && (
                                        <Table.Cell colSpan={2}>
                                            <Translation id="TR_7D_CHANGE" />
                                        </Table.Cell>
                                    )}
                                </>
                            )}
                        </Table.Row>
                    </Table.Header>
                    <Table.Body>
                        {tokensWithBalance.map(token => (
                            <TokenRow
                                type={type}
                                key={token.contract}
                                token={token}
                                account={account}
                                network={network}
                                tokenStatusType={tokenStatusType}
                                isUnverifiedTable={isUnverifiedTable}
                                hideRates={hideRates}
                                yieldOpportunities={yieldOpportunities}
                            />
                        ))}
                        {tokensWithoutBalance.length !== 0 && (
                            <>
                                <Table.Row
                                    onClick={() => setIsZeroBalanceOpen(!isZeroBalanceOpen)}
                                    data-testid="@wallet/tokens/zero-balance-toggle"
                                >
                                    <Table.Cell colSpan={1}>
                                        <DropdownRow
                                            isActive={isZeroBalanceOpen}
                                            text="ZERO_BALANCE_TOKENS"
                                            typographyStyle="body-sm"
                                            intent="neutral"
                                            priority="secondary"
                                        />
                                    </Table.Cell>
                                    <Table.Cell colSpan={hideRates ? 2 : 4} />
                                </Table.Row>
                                {tokensWithoutBalance.map(token => (
                                    <TokenRow
                                        type={type}
                                        key={token.contract}
                                        token={token}
                                        account={account}
                                        network={network}
                                        tokenStatusType={tokenStatusType}
                                        isUnverifiedTable={isUnverifiedTable}
                                        hideRates={hideRates}
                                        isCollapsed={!isZeroBalanceOpen}
                                        yieldOpportunities={yieldOpportunities}
                                    />
                                ))}
                            </>
                        )}
                    </Table.Body>
                </Table>
            )}
        </Card>
    );
};
