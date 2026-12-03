import type { ExchangeTrade } from 'invity-api';

import { type TradingBridgeSpeed } from '@suite-common/trading';
import { getTranslation } from '@suite-native/intl';

import { BRIDGE_SPEED_PICKER_TEST_ID, BridgeSpeedPicker } from './BridgeSpeedPicker';
import { renderWithTradingProvider } from '../../../../test-utils/tradingTestUtils';

const bridgeQuote = {
    exchange: 'circlecctp',
    send: 'base--0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
    receive: 'arbitrum--0xaf88d065e77c8cc2239327c5edb3a432268e5831',
    sendStringAmount: '800',
    receiveStringAmount: '800',
} as ExchangeTrade;

describe('BridgeSpeedPicker', () => {
    const renderBridgeSpeedPicker = (bridgeSpeed: TradingBridgeSpeed | undefined) =>
        renderWithTradingProvider(<BridgeSpeedPicker onBridgeSpeedConfirmed={jest.fn()} />, {
            tradeType: 'exchange',
            overrides: {
                wallet: {
                    trading: {
                        exchange: {
                            selectedQuote: { ...bridgeQuote, bridgeSpeed } as ExchangeTrade,
                        },
                    },
                },
            },
        });

    it('should render null when the selected quote has no bridge speed', async () => {
        const { toJSON } = await renderBridgeSpeedPicker(undefined);

        expect(toJSON()).toBeNull();
    });

    it('should render picker with standard summary', async () => {
        const { getByTestId, getByText } = await renderBridgeSpeedPicker('standard');

        expect(getByTestId(BRIDGE_SPEED_PICKER_TEST_ID)).toBeOnTheScreen();
        expect(getByText(getTranslation('moduleTrading.bridgeSpeed.label'))).toBeOnTheScreen();
        expect(
            getByText(
                getTranslation('moduleTrading.bridgeSpeed.summary', {
                    title: getTranslation('moduleTrading.bridgeSpeed.standard.title'),
                    fee: getTranslation('moduleTrading.bridgeSpeed.standard.fee'),
                }),
            ),
        ).toBeOnTheScreen();
    });

    it('should render fast summary when bridgeSpeed is fast', async () => {
        const { getByText } = await renderBridgeSpeedPicker('fast');

        expect(
            getByText(
                getTranslation('moduleTrading.bridgeSpeed.summary', {
                    title: getTranslation('moduleTrading.bridgeSpeed.fast.title'),
                    fee: getTranslation('moduleTrading.bridgeSpeed.fast.fee'),
                }),
            ),
        ).toBeOnTheScreen();
    });
});
