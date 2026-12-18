import type { ExchangeBridgeSpeed, ExchangeBridgeSpeedOption, ExchangeTrade } from 'invity-api';

import { getTranslation } from '@suite-native/intl';
import { fireEvent, within } from '@suite-native/test-utils-store';

import { BRIDGE_SPEED_PICKER_TEST_ID, BridgeSpeedPicker } from './BridgeSpeedPicker';
import { renderWithTradingProvider } from '../../../../test-utils/tradingTestUtils';

const bridgeQuote = {
    exchange: 'circlecctp',
    send: 'base--0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
    receive: 'arbitrum--0xaf88d065e77c8cc2239327c5edb3a432268e5831',
    sendStringAmount: '800',
    receiveStringAmount: '800',
} as ExchangeTrade;

const fastOption: ExchangeBridgeSpeedOption = {
    speed: 'fast',
    feePercent: 0.01,
    forwardFee: '0.2',
};
const standardOption: ExchangeBridgeSpeedOption = {
    speed: 'standard',
    feePercent: 0,
    forwardFee: '0.1',
};

type BridgeSpeedFields = Pick<ExchangeTrade, 'bridgeSpeed' | 'bridgeSpeeds'>;

const mockShowSheet = jest.fn();

jest.mock('@suite-native/atoms', () => ({
    ...jest.requireActual('@suite-native/atoms'),
    useBottomSheetControls: () => ({
        isSheetVisible: false,
        showSheet: mockShowSheet,
        hideSheet: jest.fn(),
    }),
}));

describe('BridgeSpeedPicker', () => {
    const renderBridgeSpeedPicker = (bridgeFields: BridgeSpeedFields, isLoading = false) =>
        renderWithTradingProvider(
            <BridgeSpeedPicker onBridgeSpeedChange={jest.fn()} isLoading={isLoading} />,
            {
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
            },
        );

    it.each<[string, BridgeSpeedFields]>([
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

    it.each<[ExchangeBridgeSpeed, string]>([
        ['standard', 'Standard'],
        ['fast', 'Fast'],
    ])('should render only the title of the selected %s option', async (bridgeSpeed, title) => {
        const { getByTestId } = await renderBridgeSpeedPicker({
            bridgeSpeed,
            bridgeSpeeds: [fastOption, standardOption],
        });
        const picker = within(getByTestId(BRIDGE_SPEED_PICKER_TEST_ID));

        expect(
            picker.getByText(getTranslation('moduleTrading.bridgeSpeed.label')),
        ).toBeOnTheScreen();
        expect(picker.getByText(title)).toBeOnTheScreen();
        expect(picker.queryByText(/%|Free/)).toBeNull();
    });

    it('should render skeleton and ignore presses while loading', async () => {
        const { getByTestId, getByLabelText } = await renderBridgeSpeedPicker(
            { bridgeSpeed: 'standard', bridgeSpeeds: [fastOption, standardOption] },
            true,
        );
        const picker = getByTestId(BRIDGE_SPEED_PICKER_TEST_ID);

        expect(getByLabelText(getTranslation('tradingAtoms.quotesLoadingLabel'))).toBeOnTheScreen();
        expect(within(picker).queryByText('Standard')).toBeNull();

        await fireEvent.press(picker);

        expect(mockShowSheet).not.toHaveBeenCalled();
    });
});
