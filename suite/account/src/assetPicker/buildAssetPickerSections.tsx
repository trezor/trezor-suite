import { type AssetPickerRow, type AssetPickerSection } from '@suite/assets';
import { toTokenAddress } from '@suite-common/tokens';
import { type AssetBalance, asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { asAmountSubunit, subunitsToUnits, toFiatCurrency } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type AccountAsset,
    type AccountAssetGroup,
    type AccountAssetSelection,
    type UseAccountAssetPickerSectionsParams,
} from './accountAssetTypes';
import { AccountLabel } from '../labels/AccountLabel';

type BuildAssetPickerSectionsParams = Pick<
    UseAccountAssetPickerSectionsParams,
    'accounts' | 'hasAccountHeaders' | 'getTestId'
> & {
    ratesBySymbol: Readonly<Record<NetworkSymbol, number>>;
};

const getBalance = (
    { account, token }: AccountAssetSelection,
    rate?: number,
): AssetBalance | undefined => {
    if (token) {
        if (!token.balance) return undefined;

        return {
            cryptoAmount: token.balance,
            fiatAmount: token.fiatValue ? asBaseCurrencyAmount(token.fiatValue) : null,
        };
    }

    const cryptoAmount = subunitsToUnits({
        value: asAmountSubunit(new BigNumber(account.balance)),
        symbol: account.symbol,
    }).toFixed();

    return { cryptoAmount, fiatAmount: toFiatCurrency({ amount: cryptoAmount, rate }) };
};

export const buildAssetPickerSections = ({
    accounts,
    hasAccountHeaders = true,
    getTestId,
    ratesBySymbol,
}: BuildAssetPickerSectionsParams): AssetPickerSection<AccountAssetSelection>[] =>
    accounts.map(({ account, assets, groups }) => {
        const rate = ratesBySymbol[account.symbol];
        const buildRow = (
            asset: AccountAsset,
            group?: AccountAssetGroup,
        ): AssetPickerRow<AccountAssetSelection> => {
            const token = asset.type === 'token' ? asset.token : undefined;
            const value = { account, token };

            return {
                networkSymbol: account.symbol,
                contractAddress: token ? toTokenAddress(token.contract) : undefined,
                tokenSymbol: token?.symbol,
                value,
                balance: getBalance(value, rate),
                isDisabled: group?.isDisabled,
                'data-testid': getTestId?.(value, !!group),
            };
        };

        return {
            label: hasAccountHeaders ? (
                <AccountLabel account={account} showAccountTypeBadge accountTypeBadgeSize="small" />
            ) : undefined,
            rows: assets.map(asset => buildRow(asset)),
            groups: groups?.map(group => ({
                key: `${account.key}:${group.key}`,
                label: group.label,
                rows: group.assets.map(asset => buildRow(asset, group)),
                'data-testid': group['data-testid'],
            })),
        };
    });
