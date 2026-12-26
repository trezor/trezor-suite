import '@suite-common/test-utils/globalOverrides';

import { combineReducers } from '@reduxjs/toolkit';
import { screen } from '@testing-library/react';

import { MODAL_CONTEXT_NONE, type ModalRootState, modalReducer, selectModal } from '@suite/modal';
import { type SuiteSettingsRootState, suiteSettingsInitialState } from '@suite/settings';
import { ReduxModal } from '@suite-app/app-modal';
import {
    CALL_SOURCE_WALLETCONNECT,
    type ConnectPopupCallInnerThunkDeps,
    type ConnectPopupStateRootState,
    createRequestPopupCall,
    prepareConnectPopupReducer,
} from '@suite-common/connect-popup';
import {
    type DeviceReducerState,
    type DeviceRootState,
    deviceInitialState,
} from '@suite-common/device';
import { type NetworksRootState } from '@suite-common/networks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { type TrezorDevice, asDeviceKey } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type BlockchainRootState,
    type DefaultTrezorUIEventHandlerThunkDeps,
    blockchainInitialState,
    defaultTrezorUIEventHandlerThunk,
} from '@suite-common/wallet-core';
import TrezorConnect, { UI_EVENTS } from '@trezor/connect';
import { mock, mockNotExpected } from '@trezor/dependency-injection';
import { DeviceModelInternal } from '@trezor/device-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';
import { renderWithProviders } from '@trezor/suite/mocks';

import { createConnectInitUIEventHooks } from './createConnectInitUIEventHooks';

const mockTrezorOne = (label: string, path: string) =>
    mockSuiteDevice(
        {
            key: asDeviceKey(label),
            id: label,
            path,
            connected: true,
            state: { staticSessionId: `wallet@${label}:0` },
        },
        { internal_model: DeviceModelInternal.T1B1, label },
    );

const selected = mockTrezorOne('Selected', '1');
const other = mockTrezorOne('Other', '2');

type TestState = BlockchainRootState &
    ConnectPopupStateRootState &
    DeviceRootState &
    ModalRootState &
    NetworksRootState &
    SuiteSettingsRootState;
type TestDeps = ConnectPopupCallInnerThunkDeps & DefaultTrezorUIEventHandlerThunkDeps;

const initTest = () => {
    const deviceState: DeviceReducerState = {
        ...deviceInitialState,
        devices: [selected, other],
        selectedDevice: selected,
    };
    const networksState = mockNetworksState([]);
    const { services } = createTestCompositionRoot<TestDeps, TestState>({
        reducer: combineReducers({
            connectPopup: prepareConnectPopupReducer({
                actionTypes: { storageLoad: mockActionType('storageLoad') },
            }),
            device: () => deviceState,
            modal: modalReducer,
            networks: () => networksState,
            suiteSettings: () => suiteSettingsInitialState,
            wallet: combineReducers({ blockchain: () => blockchainInitialState }),
        }),
        services: ({ dispatch, getState }) => ({
            analytics: {
                init: mockNotExpected('init'),
                enable: mockNotExpected('enable'),
                disable: mockNotExpected('disable'),
                isEnabled: mockNotExpected('isEnabled'),
                setUrl: mockNotExpected('setUrl'),
                setLoggerEnabled: mockNotExpected('setLoggerEnabled'),
                report: mock(),
            },
            connectInitUIEventHooks: createConnectInitUIEventHooks({ dispatch, getState }),
        }),
    });
    const { store } = services;

    return {
        services,
        // What Connect reports once all PIN attempts on the device have failed.
        depletePinAttempts: (device: TrezorDevice) =>
            store.dispatch(
                defaultTrezorUIEventHandlerThunk({
                    type: UI_EVENTS.PIN_INVALID_ATTEMPTS_DEPLETED,
                    payload: { device },
                }),
            ),
        renderModal: () => {
            const modal = selectModal(store.getState());
            if (modal.context === MODAL_CONTEXT_NONE) throw new Error('No modal is open');

            renderWithProviders(services, <ReduxModal {...modal} />);
        },
    };
};

describe('the modal of a wrong PIN', () => {
    it('names the selected device when it has asked for the PIN', async () => {
        const { depletePinAttempts, renderModal } = initTest();
        await depletePinAttempts(selected);
        renderModal();

        expect(await screen.findByTestId('@modal/pin')).toHaveTextContent('Selected');
    });

    it('names the device a popup call runs on, not the selected one', async () => {
        const { services, depletePinAttempts, renderModal } = initTest();
        const { dispatch, getState } = services.store;
        jest.spyOn(TrezorConnect, 'getCoinInfo').mockResolvedValue({
            success: true,
            payload: { type: 'bitcoin', shortcut: 'BTC', label: 'Bitcoin' },
        } as any);
        const call = jest.spyOn(TrezorConnect, 'call').mockImplementation((async () => {
            await depletePinAttempts(other);

            return { success: false, error: { code: 'Failure_PinInvalid', message: '' } };
        }) as any);

        await createRequestPopupCall({
            dispatch,
            getState,
            shouldReplacePendingCalls: false,
        })({
            method: 'signMessage',
            payload: { path: "m/84'/0'/0'/0/0", message: '', device: { state: other.state } },
            source: {
                type: CALL_SOURCE_WALLETCONNECT,
                origin: 'https://dapp.example',
                manifest: { appName: 'dapp' },
            },
        });
        expect(call).toHaveBeenCalledWith(
            expect.objectContaining({ device: expect.objectContaining({ state: other.state }) }),
        );
        renderModal();

        const modal = await screen.findByTestId('@modal/pin');
        expect(modal).toHaveTextContent('Other');
        expect(modal).not.toHaveTextContent('Selected');
    });
});
