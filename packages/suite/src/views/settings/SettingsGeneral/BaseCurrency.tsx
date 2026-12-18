import { useMemo } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation, useTranslation } from '@suite/intl';
import { Anchor, SettingsAnchor } from '@suite/router';
import {
    injectFiatRatesCoordinator,
    selectBaseCurrency,
    setBaseCurrency,
    updateMissingTxFiatRatesThunk,
} from '@suite-common/wallet-core';
import { buildCurrencyLongOption, buildCurrencyShortOption } from '@suite-common/wallet-utils';
import {
    type BaseCurrencyCode,
    fiatBaseCurrencies,
    valuablesBaseCurrencies,
} from '@trezor/blockchain-link-types';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { typedObjectKeys } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';

export const BaseCurrency = () => {
    const { analytics, dispatch, fiatRatesCoordinator } = useServices(
        injectDesktopAnalytics,
        injectDispatch,
        injectFiatRatesCoordinator,
    );
    const { translationString } = useTranslation();
    const baseCurrencyCode = useSelector(selectBaseCurrency);

    const value = buildCurrencyShortOption({ currency: baseCurrencyCode, areSatsDisplayed: false });

    const handleChange = (option: { value: BaseCurrencyCode; label: string }) => {
        dispatch(setBaseCurrency(option.value));
        fiatRatesCoordinator.requestWalletRates();
        dispatch(updateMissingTxFiatRatesThunk({ localCurrency: option.value }));
        analytics.report({
            type: events.settingsGeneralChangeFiatEvent.name,
            payload: {
                fiat: option.value,
            },
        });
    };

    const options = useMemo(
        () => [
            {
                label: translationString('TR_BASE_CURRENCY_FIAT'),
                options: typedObjectKeys(fiatBaseCurrencies).map(currency =>
                    buildCurrencyLongOption({ currency, areSatsDisplayed: false }),
                ),
            },
            {
                label: translationString('TR_BASE_CURRENCY_VALUABLES'),
                options: typedObjectKeys(valuablesBaseCurrencies).map(currency =>
                    buildCurrencyLongOption({ currency, areSatsDisplayed: false }),
                ),
            },
        ],

        [translationString],
    );

    return (
        <Anchor anchorId={SettingsAnchor.Fiat}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_BASE_CURRENCY" />}
                    actions={
                        <SectionItem.Select
                            isSearchable
                            onChange={handleChange}
                            value={value}
                            options={options}
                            data-testid="@settings/fiat-select"
                        />
                    }
                />
            )}
        </Anchor>
    );
};
