import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { Form } from '@suite-native/forms';
import { getTranslation } from '@suite-native/intl';
import { act, userEvent } from '@suite-native/test-utils-store';
import { btcAsset, usdcAsset } from '@suite-native/trading-fixtures';
import { type SellFormType } from '@suite-native/trading-types';
import { PROTO } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { SellSendAmountInput, type SellSendAmountInputProps } from './SellSendAmountInput';
import { useSellForm } from '../../../hooks/sell/useSellForm';
import {
    type PreloadedStatePartial,
    type TradingTestPreloadedState,
    renderHookWithTradingProvider,
    renderWithTradingProvider,
} from '../../../test-utils/tradingTestUtils';

const mockUseAmountInputDecimals = jest.fn(
    (_account?: Account, _contractAddress?: TokenAddress) => 8,
);

jest.mock('../../../hooks/general/useAmountInputDecimals', () => ({
    useAmountInputDecimals: jest.fn((account?: Account, contractAddress?: TokenAddress) =>
        mockUseAmountInputDecimals(account, contractAddress),
    ),
}));

describe('SellSendAmountInput', () => {
    const renderCryptoAmountInput = (
        props: Partial<SellSendAmountInputProps>,
        form: SellFormType,
        overrides: PreloadedStatePartial<TradingTestPreloadedState> = {},
    ) =>
        renderWithTradingProvider(
            <Form form={form}>
                <SellSendAmountInput showAssetsScreen={jest.fn()} {...props} />
            </Form>,
            { tradeType: 'sell', overrides },
        );

    const renderUseTradingSellForm = async (
        overrides: PreloadedStatePartial<TradingTestPreloadedState> = {},
    ) => {
        const { result } = await renderHookWithTradingProvider(() => useSellForm(), {
            tradeType: 'sell',
            overrides,
        });

        return result.current;
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('should set send value in form', async () => {
        const form = await renderUseTradingSellForm();
        await act(() => {
            form.setValue('sendAsset', btcAsset);
        });
        const { getByLabelText } = await renderCryptoAmountInput({}, form);

        await userEvent.type(
            getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel')),
            '100',
        );

        expect(form.getValues('cryptoStringAmount')).toEqual('100');
    });

    it('should be disabled when asset is not selected', async () => {
        const form = await renderUseTradingSellForm();
        const { getByLabelText } = await renderCryptoAmountInput({}, form);

        expect(
            getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel')),
        ).toBeDisabled();
    });

    it('should call showAssetsScreen when disabled and pressed', async () => {
        const showAssetsScreen = jest.fn();
        const form = await renderUseTradingSellForm();
        const { getByLabelText } = await renderCryptoAmountInput({ showAssetsScreen }, form);

        await userEvent.press(
            getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel')),
        );

        expect(showAssetsScreen).toHaveBeenCalledTimes(1);
    });

    it('should not call showAssetsScreen when enabled and pressed', async () => {
        const showAssetsScreen = jest.fn();
        const form = await renderUseTradingSellForm();
        await act(() => {
            form.setValue('sendAsset', btcAsset);
        });
        const { getByLabelText } = await renderCryptoAmountInput({ showAssetsScreen }, form);

        await userEvent.press(
            getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel')),
        );

        expect(showAssetsScreen).not.toHaveBeenCalled();
    });

    it('should format input value to be decimal by default', async () => {
        const form = await renderUseTradingSellForm();
        await act(() => {
            form.setValue('sendAsset', btcAsset);
        });
        const { getByLabelText } = await renderCryptoAmountInput({}, form);

        await userEvent.type(
            getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel')),
            'asd1.123',
        );

        expect(form.getValues('cryptoStringAmount')).toEqual('1.123');
        expect(
            getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel')),
        ).toHaveDisplayValue('1.123');
    });

    it('should preserve a leading-zero decimal while typing', async () => {
        const form = await renderUseTradingSellForm();
        await act(() => {
            form.setValue('sendAsset', btcAsset);
        });
        const { getByLabelText } = await renderCryptoAmountInput({}, form);
        const input = getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel'));

        await userEvent.type(input, '0.0001');

        expect(form.getValues('cryptoStringAmount')).toEqual('0.0001');
        expect(input).toHaveDisplayValue('0.0001');
    });

    it('should format input value to be integer when BTC asset is selected and value should be displayed in sats', async () => {
        const overrides = {
            wallet: { settings: { bitcoinAmountUnit: PROTO.AmountUnit.SATOSHI } },
        };
        const form = await renderUseTradingSellForm(overrides);
        await act(() => {
            form.setValue('sendAsset', btcAsset);
        });
        const { getByLabelText } = await renderCryptoAmountInput({}, form, overrides);

        await userEvent.type(
            getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel')),
            'asd1.123',
        );

        expect(form.getValues('cryptoStringAmount')).toEqual('1123');
        expect(
            getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel')),
        ).toHaveDisplayValue('1,123');
    });

    it('should always escape non-numeric characters', async () => {
        const overrides = {
            wallet: { settings: { bitcoinAmountUnit: PROTO.AmountUnit.SATOSHI } },
        };
        const form = await renderUseTradingSellForm(overrides);
        await act(() => {
            form.setValue('sendAsset', btcAsset);
        });
        const { getByLabelText } = await renderCryptoAmountInput({}, form, overrides);

        await userEvent.type(
            getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel')),
            'asd',
        );

        expect(form.getValues('cryptoStringAmount')).toBeUndefined();
        expect(
            getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel')),
        ).toHaveDisplayValue('');
    });

    it('should limit value to decimals based on useAmountInputDecimals return value', async () => {
        const accountKey = mockAccountKey({
            symbol: asNetworkSymbol('eth'),
            descriptor: 'accountKey',
        });
        const form = await renderUseTradingSellForm();
        await act(() => {
            form.setValue('sendAsset', usdcAsset);
            form.setValue('sendAccount', {
                key: accountKey,
                symbol: asNetworkSymbol('eth'),
            } as Account);
        });
        const { getByLabelText } = await renderCryptoAmountInput({}, form);

        await userEvent.type(
            getByLabelText(getTranslation('moduleTrading.selectCoinToSell.amountLabel')),
            '1.0123456789',
        );

        expect(form.getValues('cryptoStringAmount')).toEqual('1.01234567');
        expect(mockUseAmountInputDecimals).toHaveBeenLastCalledWith(
            { key: accountKey, symbol: 'eth' },
            '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
        );
    });

    it('should display loading skeleton while amountInCrypto is false and quotes are loading', async () => {
        const overrides = { wallet: { trading: { sell: { isLoading: true } } } };
        const form = await renderUseTradingSellForm(overrides);

        await act(() => {
            form.setValue('amountInCrypto', false);
        });

        const { getByLabelText } = await renderCryptoAmountInput({}, form, overrides);

        expect(
            getByLabelText(getTranslation('moduleTrading.tradingScreen.quotesLoadingLabel')),
        ).toBeTruthy();
    });

    it('should not display loading skeleton when amountInCrypto is true', async () => {
        const overrides = { wallet: { trading: { sell: { isLoading: true } } } };
        const form = await renderUseTradingSellForm(overrides);

        await act(() => {
            form.setValue('amountInCrypto', true);
        });

        const { queryByLabelText } = await renderCryptoAmountInput({}, form, overrides);

        expect(
            queryByLabelText(getTranslation('moduleTrading.tradingScreen.quotesLoadingLabel')),
        ).toBeNull();
    });
});
