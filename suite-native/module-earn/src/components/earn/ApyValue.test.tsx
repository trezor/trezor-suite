import { Text } from '@suite-native/atoms';
import { renderWithBasicProvider } from '@suite-native/test-utils';

import { ApyValue } from './ApyValue';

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
                <ApyValue apy={0} isNotEarning withLabel />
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
