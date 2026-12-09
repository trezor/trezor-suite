import { type ExchangeTrade } from 'invity-api';

import { fireEvent } from '@suite-native/test-utils-store';
import { usdcAsset } from '@suite-native/trading-fixtures';

import { BridgeSpeedBottomSheet } from './BridgeSpeedBottomSheet';
import { renderWithTradingProvider } from '../../../../test-utils/tradingTestUtils';

const fastOption = { speed: 'fast', feePercent: 0.05, forwardFee: '0.2' } as const;
const standardOption = { speed: 'standard', feePercent: 0, forwardFee: '0.1' } as const;

describe('BridgeSpeedBottomSheet', () => {
    const renderWithSelectHandlers = async () => {
        const onClose = jest.fn();
        const onSelect = jest.fn();
        const { getByTestId } = await renderWithTradingProvider(
            <BridgeSpeedBottomSheet
                isVisible
                selectedBridgeSpeed="fast"
                bridgeSpeedOptions={[fastOption, standardOption]}
                onClose={onClose}
                onSelect={onSelect}
            />,
            { tradeType: 'exchange' },
        );

        return { getByTestId, onClose, onSelect };
    };

    it('should render only the bridge speed options of the quote with their fees', async () => {
        const { getByTestId, getByText, queryByTestId } = await renderWithTradingProvider(
            <BridgeSpeedBottomSheet
                isVisible
                selectedBridgeSpeed="fast"
                bridgeSpeedOptions={[fastOption]}
                onClose={jest.fn()}
                onSelect={jest.fn()}
            />,
            { tradeType: 'exchange' },
        );

        expect(getByTestId('@trading/exchange/bridge-speed-option-fast')).toBeOnTheScreen();
        expect(getByText('0.05%')).toBeOnTheScreen();
        expect(queryByTestId('@trading/exchange/bridge-speed-option-standard')).toBeNull();
    });

    it('should render the forwarding fee note of the selected option in the send currency', async () => {
        const { getByText, queryByText } = await renderWithTradingProvider(
            <BridgeSpeedBottomSheet
                isVisible
                selectedBridgeSpeed="fast"
                bridgeSpeedOptions={[fastOption, standardOption]}
                onClose={jest.fn()}
                onSelect={jest.fn()}
            />,
            {
                tradeType: 'exchange',
                overrides: {
                    wallet: {
                        trading: {
                            exchange: {
                                selectedQuote: { send: usdcAsset.cryptoId } as ExchangeTrade,
                            },
                        },
                    },
                },
            },
        );

        expect(getByText(/0\.2 USDC forwarding fee/)).toBeOnTheScreen();
        expect(queryByText(/0\.1 USDC/)).toBeNull();
    });

    it('should close and select a different option when it is pressed', async () => {
        const { getByTestId, onClose, onSelect } = await renderWithSelectHandlers();

        await fireEvent.press(getByTestId('@trading/exchange/bridge-speed-option-standard'));

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onSelect).toHaveBeenCalledWith('standard');
    });

    it('should close without selecting when the already selected option is pressed', async () => {
        const { getByTestId, onClose, onSelect } = await renderWithSelectHandlers();

        await fireEvent.press(getByTestId('@trading/exchange/bridge-speed-option-fast'));

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onSelect).not.toHaveBeenCalled();
    });
});
