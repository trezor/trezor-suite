import { type CryptoId } from 'invity-api';

import {
    type AccountAssetGroup,
    type AccountAssets,
    type AccountWithOptionalLabel,
} from '@suite/account';
import { Translation } from '@suite/intl';
import { getCryptoId, groupTradeableAssetsByTradability } from '@suite-common/trading';
import {
    type BaseCurrencyAmount,
    type RatesByKey,
    asBaseCurrencyAmount,
} from '@suite-common/wallet-types';
import { getAccountFiatBalance } from '@suite-common/wallet-utils';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';

export const getAccountTestId = (account: AccountWithOptionalLabel) =>
    `@asset-picker/sell/option/${account.accountType}/${account.symbol}/${account.index}`;

export type BuildGroupedAssetOptionsParams = {
    accountAssets: readonly AccountAssets[];
    tradableCryptoIds: Set<CryptoId>;
    threshold: BaseCurrencyAmount | null;
    fiatRates: RatesByKey | undefined;
    baseCurrencyCode: BaseCurrencyCode;
};

export const buildGroupedAssetOptions = ({
    accountAssets,
    tradableCryptoIds,
    threshold,
    fiatRates,
    baseCurrencyCode,
}: BuildGroupedAssetOptionsParams): AccountAssets[] =>
    accountAssets.map(({ account, assets: rows }) => {
        const { assets, lowBalanceAssets, nonTradeableAssets } = groupTradeableAssetsByTradability({
            assets: rows,
            threshold,
            getFiatBalance: asset => {
                if (asset.type === 'token') {
                    return asset.token.fiatValue
                        ? asBaseCurrencyAmount(asset.token.fiatValue)
                        : null;
                }

                return getAccountFiatBalance({
                    account,
                    baseCurrencyCode,
                    rates: fiatRates,
                    shouldIncludeTokens: false,
                });
            },
            getIsTradeable: asset => {
                const contract = asset.type === 'token' ? asset.token.contract : undefined;

                return tradableCryptoIds.has(getCryptoId(account.symbol, contract));
            },
        });

        const groups: AccountAssetGroup[] = [];
        const accountTestId = getAccountTestId(account);

        if (lowBalanceAssets.length > 0) {
            groups.push({
                key: 'low-balance',
                label: <Translation id="TR_ASSET_PICKER_LOW_BALANCE" />,
                assets: lowBalanceAssets,
                'data-testid': `${accountTestId}/low-balance`,
            });
        }

        if (nonTradeableAssets.length > 0) {
            groups.push({
                key: 'non-tradable',
                label: <Translation id="TR_ASSET_PICKER_NON_TRADABLE" />,
                assets: nonTradeableAssets,
                isDisabled: true,
                'data-testid': `${accountTestId}/non-tradable`,
            });
        }

        return { account, assets, groups };
    });
