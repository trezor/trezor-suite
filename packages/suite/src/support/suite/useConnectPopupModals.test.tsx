import { type PropsWithChildren } from 'react';

import { renderHook } from '@testing-library/react';

import { selectIsConnectionModalOpen } from '@suite/device';
import { selectIsDeviceLocked } from '@suite/locks';
import {
    MODAL_CONTEXT_DEVICE,
    MODAL_CONTEXT_USER,
    openModal,
    selectModalContext,
    selectModalType,
} from '@suite/modal';
import { selectRouteName } from '@suite/router';
import { selectConnectPopupCall } from '@suite-common/connect-popup';
import { ServicesProvider } from '@trezor/dependency-injection';

import { useConnectPopupModals } from './useConnectPopupModals';

const mockSelectorValues = new Map<unknown, unknown>();

jest.mock('#src/hooks/suite/useSelector', () => ({
    useSelector: (selector: unknown) => mockSelectorValues.get(selector),
}));

type SetupParams = {
    modalContext: string;
    modalType?: string;
    isDeviceLocked: boolean;
};

const renderConnectPopupModals = ({ modalContext, modalType, isDeviceLocked }: SetupParams) => {
    mockSelectorValues.clear();
    mockSelectorValues.set(selectConnectPopupCall, { state: 'call-error', timestamp: 0 });
    mockSelectorValues.set(selectModalContext, modalContext);
    mockSelectorValues.set(selectModalType, modalType);
    mockSelectorValues.set(selectRouteName, 'suite-index');
    mockSelectorValues.set(selectIsConnectionModalOpen, false);
    mockSelectorValues.set(selectIsDeviceLocked, isDeviceLocked);

    const dispatch = jest.fn();
    renderHook(useConnectPopupModals, {
        wrapper: ({ children }: PropsWithChildren) => (
            <ServicesProvider services={{ store: { dispatch } }}>{children}</ServicesProvider>
        ),
    });

    return { dispatch };
};

const connectErrorModalAction = openModal({ type: 'connect-error' });

describe('useConnectPopupModals', () => {
    it('keeps the PIN modal requested while the device is busy after a reconnect error', () => {
        const { dispatch } = renderConnectPopupModals({
            modalContext: MODAL_CONTEXT_DEVICE,
            isDeviceLocked: true,
        });

        expect(dispatch).not.toHaveBeenCalledWith(connectErrorModalAction);
    });

    it('replaces a stale device modal with the error modal once the device is idle', () => {
        const { dispatch } = renderConnectPopupModals({
            modalContext: MODAL_CONTEXT_DEVICE,
            isDeviceLocked: false,
        });

        expect(dispatch).toHaveBeenCalledWith(connectErrorModalAction);
    });

    it('replaces another connect modal with the error modal while the device is busy', () => {
        const { dispatch } = renderConnectPopupModals({
            modalContext: MODAL_CONTEXT_USER,
            modalType: 'connect-loading',
            isDeviceLocked: true,
        });

        expect(dispatch).toHaveBeenCalledWith(connectErrorModalAction);
    });
});
