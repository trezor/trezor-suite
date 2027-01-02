import { useMemo } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation, useTranslation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { selectBaseCurrency, setBaseCurrency } from '@suite-common/wallet-core';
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

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { useSelector } from '#src/hooks/suite/useSelector';

export const BaseCurrency = () => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { translationString } = useTranslation();
    const baseCurrencyCode = useSelector(selectBaseCurrency);

    const value = buildCurrencyShortOption({ currency: baseCurrencyCode, areSatsDisplayed: false });

    const handleChange = (option: { value: BaseCurrencyCode; label: string }) => {
        dispatch(setBaseCurrency(option.value));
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
        <AnchoredSectionItem
            anchorId={SettingsAnchor.Fiat}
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
    );
};
