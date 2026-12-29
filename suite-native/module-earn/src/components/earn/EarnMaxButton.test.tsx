import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { type useFormContext } from '@suite-native/forms';
import { fireEvent, renderWithStoreProvider, screen } from '@suite-native/test-utils-store';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { EarnMaxButton, type EarnMaxButtonVariant } from './EarnMaxButton';
import { type EarnFormValues } from '../../utils/earn/earnFormSchema';

const mockSetValue = mock<ReturnType<typeof useFormContext<EarnFormValues>>['setValue']>();

jest.mock('@suite-native/forms', () => ({
    ...jest.requireActual('@suite-native/forms'),
    useFormContext: () => ({ setValue: mockSetValue }),
}));
jest.mock('@suite-native/formatters', () => ({
    ...jest.requireActual('@suite-native/formatters'),
    useCryptoFiatConverters: () => undefined,
}));

type RenderParams = {
    isChecked?: boolean;
    variant?: EarnMaxButtonVariant;
};

const renderMaxButton = async ({ isChecked = false, variant }: RenderParams = {}) => {
    const services: NativeAnalyticsDep = {
        analytics: mockNativeAnalytics(mock<NativeAnalyticsDep['analytics']['report']>()),
    };

    await renderWithStoreProvider(
        <EarnMaxButton
            symbol={asNetworkSymbol('eth')}
            maxAmount="2.05"
            isChecked={isChecked}
            onChange={mock()}
            variant={variant}
        />,
        {
            services,
            preloadedState: {
                wallet: { settings: { localCurrency: 'usd', bitcoinAmountUnit: 0 } },
            },
        },
    );

    return services;
};

describe('EarnMaxButton', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it.each(['stake', 'unstake'] as const)(
        'fills the most the %s form takes when it is switched on',
        async variant => {
            await renderMaxButton({ variant });

            await fireEvent.press(screen.getByRole('switch'));

            expect(mockSetValue).toHaveBeenCalledWith('amount', '2.05', { shouldValidate: true });
        },
    );

    it('clears the amount when it is switched off', async () => {
        await renderMaxButton({ isChecked: true });

        await fireEvent.press(screen.getByRole('switch'));

        expect(mockSetValue).toHaveBeenCalledWith('amount', '', { shouldValidate: false });
    });

    it.each([false, true])('reports only selecting the stake max, checked=%s', async isChecked => {
        const { analytics } = await renderMaxButton({ isChecked });

        await fireEvent.press(screen.getByRole('switch'));

        if (isChecked) {
            expect(analytics.report).not.toHaveBeenCalled();
        } else {
            expect(analytics.report).toHaveBeenCalledTimes(1);
            expect(analytics.report).toHaveBeenCalledWith({
                type: 'app/form-percent-buttons',
                payload: { type: 'staking', value: 'max' },
            });
        }
    });

    it('does not report selecting the unstake max', async () => {
        const { analytics } = await renderMaxButton({ variant: 'unstake' });

        await fireEvent.press(screen.getByRole('switch'));

        expect(analytics.report).not.toHaveBeenCalled();
    });
});
