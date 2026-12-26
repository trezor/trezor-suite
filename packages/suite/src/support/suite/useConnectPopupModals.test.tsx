import { type PropsWithChildren } from 'react';

import { renderHook } from '@testing-library/react';

import { MODAL_CONTEXT_DEVICE, openModal } from '@suite/modal';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { ServicesProvider } from '@trezor/dependency-injection';
import { type DispatchDep } from '@trezor/redux-utils';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { useConnectPopupModals } from './useConnectPopupModals';
import { mockInitialAppState } from '../../../mocks/mockInitialAppState';

type MockStateParams = { verifying?: boolean; loadingKey?: string; discoveryStatus?: string };

let mockState: unknown;

jest.mock('#src/hooks/suite/useSelector', () => ({
    useSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));

const device = mockSuiteDevice();

// A PIN prompt covers the account picker of a Connect call.
const renderWithPrompt = ({ verifying = false, loadingKey, discoveryStatus }: MockStateParams) => {
    mockState = {
        ...mockInitialAppState,
        connectPopup: {
            activeCall: { state: 'select-account', candidates: [{ verifying }], loadingKey },
            permissions: [],
        },
        device: { ...mockInitialAppState.device, devices: [device], selectedDevice: device },
        modal: { context: MODAL_CONTEXT_DEVICE, device, windowType: 'ButtonRequest_PinEntry' },
        wallet: {
            ...mockInitialAppState.wallet,
            discovery: discoveryStatus ? { [device.path]: { status: discoveryStatus } } : {},
        },
    };
    const { actions, dispatch } = createMockDispatch({ getState: () => mockState });
    const services: { store: DispatchDep } = { store: { dispatch } };
    renderHook(() => useConnectPopupModals(), {
        wrapper: ({ children }: PropsWithChildren) => (
            <ServicesProvider services={services}>{children}</ServicesProvider>
        ),
    });

    return actions;
};

describe('useConnectPopupModals', () => {
    it('returns to the account picker from a prompt its call has left on screen', () => {
        expect(renderWithPrompt({ discoveryStatus: 'complete' })).toContainEqual(
            openModal({ type: 'connect-select-account' }),
        );
    });

    it.each<[string, MockStateParams]>([
        ['an account is verified', { verifying: true }],
        ['accounts are loaded', { loadingKey: ':normal::0' }],
        ['a discovery runs', { discoveryStatus: 'progress' }],
    ])('keeps a prompt over the account picker while %s', (_, params) => {
        expect(renderWithPrompt(params)).toEqual([]);
    });
});
