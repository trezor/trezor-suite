import { useMemo } from 'react';

import { Translation } from '@suite/intl';
import { useAllYieldOpportunities } from '@suite-common/earn-stablecoin-api';
import { TokenManagementAction, selectCoinDefinitions } from '@suite-common/token-definitions';
import { selectBaseCurrency, selectCurrentFiatRates } from '@suite-common/wallet-core';
import { type SelectedAccountLoaded } from '@suite-common/wallet-types';
import {
    enhanceTokensWithRates,
    isErc4626,
    sortTokensByName,
    sortTokensWithRates,
} from '@suite-common/wallet-utils';
import { Banner, Column } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { getTokens } from '#src/utils/wallet/tokenUtils';

import { NoTokens } from '../common/NoTokens';
import { TokensTable } from '../common/TokensTable/TokensTable';

interface DefiTokensTableProps {
    selectedAccount: SelectedAccountLoaded;
    searchQuery: string;
}

export const DefiTokensTable = ({ selectedAccount, searchQuery }: DefiTokensTableProps) => {
    const { account, network } = selectedAccount;

    const fiatRates = useSelector(selectCurrentFiatRates);
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const coinDefinitions = useSelector(state => selectCoinDefinitions(state, account.symbol));

    const { data: yieldOpportunities } = useAllYieldOpportunities();

    const enhancedTokens = useMemo(() => {
        const erc4626Tokens = account.tokens?.filter(isErc4626);

        const tokensWithRates = enhanceTokensWithRates(
            erc4626Tokens,
            baseCurrencyCode,
            account.symbol,
            fiatRates,
        );

        return tokensWithRates.sort(sortTokensWithRates);
    }, [account.tokens, account.symbol, baseCurrencyCode, fiatRates]);

    const tokens = useMemo(() => {
        const groupedTokens = getTokens({
            tokens: enhancedTokens,
            symbol: account.symbol,
            tokenDefinitions: coinDefinitions,
            searchQuery,
        });
        groupedTokens.shownWithoutBalance.sort(sortTokensByName);

        return groupedTokens;
    }, [enhancedTokens, account.symbol, coinDefinitions, searchQuery]);

    const hasShownTokens =
        tokens.shownWithBalance.length > 0 || tokens.shownWithoutBalance.length > 0;

    return (
        <Column gap={14}>
            <Banner intent="info" description={<Translation id="TR_DEFI_BANNER_TEXT" />} />

            {hasShownTokens || searchQuery ? (
                <TokensTable
                    type="defi"
                    account={account}
                    tokenStatusType={TokenManagementAction.HIDE}
                    tokensWithBalance={tokens.shownWithBalance}
                    tokensWithoutBalance={tokens.shownWithoutBalance}
                    network={network}
                    searchQuery={searchQuery}
                    yieldOpportunities={yieldOpportunities}
                />
            ) : (
                <NoTokens title={<Translation id="TR_DEFI_TOKENS_EMPTY" />} />
            )}
        </Column>
    );
};
