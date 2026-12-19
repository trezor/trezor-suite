import { messageSystemInitialState } from '@suite-common/message-system';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type Alert } from '@suite-native/alerts';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { deviceOnboardingReducer } from '@suite-native/device-onboarding';
import { nativeFirmwareActions, nativeFirmwareReducer } from '@suite-native/firmware';
import {
    act,
    createLightStore,
    createStaticReducer,
    fireEvent,
    renderWithStoreProvider,
} from '@suite-native/test-utils-store';
import TrezorConnect from '@trezor/connect';

import { FirmwareInstallationScreen } from './FirmwareInstallationScreen';

const mockShowAlert = jest.fn<void, [Alert]>();
const mockPopTo = jest.fn();
const mockGoBack = jest.fn();

jest.mock('@suite-native/firmware/src/components/UpdateProgressIndicator', () => ({
    UpdateProgressIndicator: () => null,
}));
jest.unmock('@suite-native/firmware');
jest.mock('@suite-native/atoms', () => ({
    ...jest.requireActual('@suite-native/atoms'),
    LottieAnimation: () => null,
}));
jest.mock('@suite-native/alerts', () => ({
    ...jest.requireActual('@suite-native/alerts'),
    useAlert: () => ({ showAlert: mockShowAlert }),
}));
jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ popTo: mockPopTo, goBack: mockGoBack, setOptions: jest.fn() }),
    useRoute: () => ({ name: 'FirmwareInstallation' }),
    useFocusEffect: jest.fn(),
}));
jest.mock('../hooks/useNavigateToNextScreenAfterFirmwareInstallation', () => ({
    useNavigateToNextScreenAfterFirmwareInstallation: () => ({}),
}));

describe('closing a failed firmware installation in onboarding', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(TrezorConnect, 'cancel').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each([true, false])(
        'ends the flow only after confirmation (device selected = %s)',
        async selected => {
            const device = selected ? mockSuiteDevice({ connected: true }) : undefined;
            const store = createLightStore({
                reducer: {
                    device: createStaticReducer({
                        selectedDevice: device,
                        devices: device ? [device] : [],
                    }),
                    firmware: createStaticReducer({ status: 'error' }),
                    nativeFirmware: nativeFirmwareReducer,
                    deviceOnboarding: deviceOnboardingReducer,
                    messageSystem: createStaticReducer(messageSystemInitialState),
                    thp: createStaticReducer({}),
                    locale: createStaticReducer({
                        systemLocaleCode: 'en',
                        appLocaleCode: 'system',
                    }),
                    wallet: createStaticReducer({
                        settings: { localCurrency: 'usd', bitcoinAmountUnit: 0 },
                    }),
                },
            });
            store.dispatch(nativeFirmwareActions.setIsFirmwareInstallationRunning(true));
            const { getByTestId } = await renderWithStoreProvider(<FirmwareInstallationScreen />, {
                services: { store, analytics: mockNativeAnalytics() },
            });
            await fireEvent.press(getByTestId('@screen/sub-header/go-back-button'));
            expect(mockGoBack).not.toHaveBeenCalled();
            expect(mockShowAlert).toHaveBeenCalledTimes(1);
            expect(store.getState().nativeFirmware.isFirmwareInstallationRunning).toBe(true);

            await act(() => mockShowAlert.mock.calls[0]?.[0].onPressPrimaryButton?.());
            expect(store.getState().nativeFirmware.isFirmwareInstallationRunning).toBe(false);
            expect(store.getState().deviceOnboarding.wasDeviceOnboardingCancelled).toBe(true);
            expect(mockPopTo).toHaveBeenCalledTimes(1);
            expect(TrezorConnect.cancel).toHaveBeenCalledTimes(selected ? 1 : 0);
        },
    );
});
