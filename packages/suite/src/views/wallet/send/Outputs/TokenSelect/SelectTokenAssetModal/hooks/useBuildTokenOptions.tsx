import { useSelector } from 'react-redux';

import { type AccountAssets, toTokenAsset } from '@suite/account';
import { Translation } from '@suite/intl';
import {
    type TokenDefinitionsRootState,
    selectCoinDefinitions,
} from '@suite-common/token-definitions';
import { selectBaseCurrency, selectCurrentFiatRates } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { enhanceTokensWithRates, sortTokensWithRates } from '@suite-common/wallet-utils';

import { getTokens } from '#src/utils/wallet/tokenUtils';

type UseBuildTokenOptionsParams = { account: Account };

export function useBuildTokenOptions({ account }: UseBuildTokenOptionsParams): AccountAssets[] {
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const fiatRates = useSelector(selectCurrentFiatRates);
    const coinDefinitions = useSelector((state: TokenDefinitionsRootState) =>
        selectCoinDefinitions(state, account.symbol),
    );

    const tokens = enhanceTokensWithRates(
        account.tokens,
        baseCurrencyCode,
        account.symbol,
        fiatRates,
    ).sort(sortTokensWithRates);
    const { shownWithBalance, hiddenWithBalance, unverifiedWithBalance } = getTokens({
        tokens,
        symbol: account.symbol,
        tokenDefinitions: coinDefinitions,
    });
    const hiddenTokens = [...hiddenWithBalance, ...unverifiedWithBalance];

    return [
        {
            account,
            assets: [{ type: 'native' }, ...shownWithBalance.map(toTokenAsset)],
            groups: [
                {
                    key: 'hidden-tokens',
                    label: <Translation id="TR_HIDDEN_TOKENS" />,
                    assets: hiddenTokens.map(toTokenAsset),
                    'data-testid': `@asset-picker/send-token/option/hidden-tokens/${account.symbol}`,
                },
            ],
        },
    ];
}
