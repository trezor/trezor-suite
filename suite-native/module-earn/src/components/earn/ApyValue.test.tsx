import { Text } from '@suite-native/atoms';
import { IntlProvider, localeInitialState } from '@suite-native/intl';
import { renderWithBasicProvider } from '@suite-native/test-utils';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';

import { ApyValue } from './ApyValue';

jest.unmock('@suite-native/intl/src/hooks/useTranslatedMessages');

describe('ApyValue', () => {
    it.each([
        ['apy', /^N\/A APY$/],
        ['apr', /^N\/A APR$/],
    ] as const)('shows an unavailable %s without a percent sign', async (rateType, expected) => {
        const { getByTestId } = await renderWithBasicProvider(
            <Text testID="rate">
                <ApyValue apy={null} withLabel rateType={rateType} />
            </Text>,
        );

        expect(getByTestId('rate')).toHaveTextContent(expected);
    });

    it.each([
        ['cs-CZ', 'apr', /^N\/A APR$/],
        ['ja-JP', 'apy', /^N\/A APY（年利率）$/],
        ['ja-JP', 'apr', /^N\/A APR（年利）$/],
    ] as const)(
        'uses the shipped %s label for unavailable %s',
        async (locale, rateType, expected) => {
            const { getByTestId } = await renderWithStoreProvider(
                <Text testID="rate">
                    <ApyValue apy={null} withLabel rateType={rateType} />
                </Text>,
                {
                    preloadedState: { locale: { ...localeInitialState, appLocaleCode: locale } },
                    wrapper: IntlProvider,
                },
            );

            expect(getByTestId('rate')).toHaveTextContent(expected);
        },
    );

    it('keeps the unavailable result for the raw zero sentinel', async () => {
        const { getByTestId } = await renderWithBasicProvider(
            <Text testID="rate">
                <ApyValue apy={0} withLabel />
            </Text>,
        );

        expect(getByTestId('rate')).toHaveTextContent(/^N\/A APY$/);
    });

    it('shows an unavailable rate without a percent sign when no label is requested', async () => {
        const { getByTestId } = await renderWithBasicProvider(
            <Text testID="rate">
                <ApyValue apy={undefined} />
            </Text>,
        );

        expect(getByTestId('rate')).toHaveTextContent(/^N\/A$/);
    });

    it('preserves the percent sign for a known zero rate', async () => {
        const { getByTestId } = await renderWithBasicProvider(
            <Text testID="rate">
                <ApyValue apy={null} isNotEarning withLabel />
            </Text>,
        );

        expect(getByTestId('rate')).toHaveTextContent(/^0% APY$/);
    });

    it('preserves the percent sign and label for a positive rate', async () => {
        const { getByTestId } = await renderWithBasicProvider(
            <Text testID="rate">
                <ApyValue apy={2.11491} withLabel rateType="apr" />
            </Text>,
        );

        expect(getByTestId('rate')).toHaveTextContent(/^~2\.11% APR$/);
    });
});
