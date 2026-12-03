import type { ExchangeTrade } from 'invity-api';

import { type TradingBridgeSpeedFields } from '@suite-common/trading';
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

const fastOption = { speed: 'fast', feePercent: 0.01, forwardFee: '0.2' } as const;
const standardOption = { speed: 'standard', feePercent: 0, forwardFee: '0.1' } as const;

describe('BridgeSpeedPicker', () => {
    const renderBridgeSpeedPicker = (bridgeFields: TradingBridgeSpeedFields) =>
        renderWithTradingProvider(<BridgeSpeedPicker onBridgeSpeedConfirmed={jest.fn()} />, {
            tradeType: 'exchange',
            overrides: {
                wallet: {
                    trading: {
                        exchange: {
                            selectedQuote: { ...bridgeQuote, ...bridgeFields } as ExchangeTrade,
                        },
                    },
                },
            },
        });

    const getSummary = (titleId: 'fast' | 'standard', fee: string) =>
        getTranslation('moduleTrading.bridgeSpeed.summary', {
            title: getTranslation(`moduleTrading.bridgeSpeed.${titleId}.title`),
            fee,
        });

    it.each<[string, TradingBridgeSpeedFields]>([
        ['the selected quote has no bridge speed', { bridgeSpeeds: [fastOption, standardOption] }],
        ['the selected quote has no bridge speed options', { bridgeSpeed: 'standard' }],
        [
            'the selected quote offers a single bridge speed option',
            { bridgeSpeed: 'standard', bridgeSpeeds: [standardOption] },
        ],
    ])('should render null when %s', async (_, bridgeFields) => {
        const { toJSON } = await renderBridgeSpeedPicker(bridgeFields);

        expect(toJSON()).toBeNull();
    });

    it('should render the free standard summary when standard is selected', async () => {
        const { getByTestId, getByText } = await renderBridgeSpeedPicker({
            bridgeSpeed: 'standard',
            bridgeSpeeds: [fastOption, standardOption],
        });

        expect(getByTestId(BRIDGE_SPEED_PICKER_TEST_ID)).toBeOnTheScreen();
        expect(getByText(getTranslation('moduleTrading.bridgeSpeed.label'))).toBeOnTheScreen();
        expect(
            getByText(getSummary('standard', getTranslation('moduleTrading.bridgeSpeed.feeFree'))),
        ).toBeOnTheScreen();
    });

    it('should render the fee of the selected option from the quote', async () => {
        const { getByText } = await renderBridgeSpeedPicker({
            bridgeSpeed: 'fast',
            bridgeSpeeds: [fastOption, standardOption],
        });

        expect(getByText(getSummary('fast', '0.01%'))).toBeOnTheScreen();
    });
});
