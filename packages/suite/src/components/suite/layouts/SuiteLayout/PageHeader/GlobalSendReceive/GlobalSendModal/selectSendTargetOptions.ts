import { type AccountAssets, toTokenAsset } from '@suite/account';
import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectBaseCurrency,
    selectCurrentFiatRates,
} from '@suite-common/wallet-core';
import { enhanceTokensWithRates } from '@suite-common/wallet-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';

import { type GlobalSendTarget } from '../types';

export type SendTargetOptionsState = FiatRatesRootState & WalletSettingsRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<SendTargetOptionsState>();

export const selectSendTargetOptions = createMemoizedSelector(
    [
        selectCurrentFiatRates,
        selectBaseCurrency,
        (_state: SendTargetOptionsState, targets: readonly GlobalSendTarget[] | undefined) =>
            targets,
    ],
    (fiatRates, baseCurrencyCode, targets): AccountAssets[] | undefined =>
        targets?.flatMap(({ account, contractAddress }): AccountAssets[] => {
            if (contractAddress === undefined) {
                return [{ account, assets: [{ type: 'native' }] }];
            }

            const heldTokens = account.tokens?.filter(token => token.contract === contractAddress);

            const tokens = enhanceTokensWithRates(
                heldTokens,
                baseCurrencyCode,
                account.symbol,
                fiatRates,
            );

            return tokens.length ? [{ account, assets: tokens.map(toTokenAsset) }] : [];
        }),
);
