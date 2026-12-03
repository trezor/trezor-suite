import { BridgeSpeedBottomSheet } from './BridgeSpeedBottomSheet';
import { renderWithTradingProvider } from '../../../../test-utils/tradingTestUtils';

const fastOption = { speed: 'fast', feePercent: 0.05, forwardFee: '0.2' } as const;

describe('BridgeSpeedBottomSheet', () => {
    it('should render only the bridge speed options of the quote with their fees', async () => {
        const { getByTestId, getByText, queryByTestId } = await renderWithTradingProvider(
            <BridgeSpeedBottomSheet
                isVisible
                selectedBridgeSpeed="fast"
                bridgeSpeedOptions={[fastOption]}
                onClose={jest.fn()}
                onBridgeSpeedConfirmed={jest.fn()}
            />,
            { tradeType: 'exchange' },
        );

        expect(getByTestId('@trading/exchange/bridge-speed-option-fast')).toBeOnTheScreen();
        expect(getByText('0.05%')).toBeOnTheScreen();
        expect(queryByTestId('@trading/exchange/bridge-speed-option-standard')).toBeNull();
    });
});
