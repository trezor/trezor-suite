import { type UnknownAction } from '@reduxjs/toolkit';

import { deviceActions } from '@suite-common/device';
import { type UserContextPayload } from '@suite-common/suite-types';
import { THP_BUTTON_REQUESTS_NAMES } from '@suite-common/thp';
import {
    type Device,
    type DeviceButtonRequestCode,
    type PROTO,
    UI_EVENTS,
    UI_REQUESTS,
    type UiRequestButtonData,
    type UiRequestConfirmation,
    type UiRequestSelectFee,
    isUiEventOfType,
    isUiRequestOfType,
} from '@trezor/connect';
import { isArrayMember } from '@trezor/utils';

import {
    MODAL_CONTEXT_DEVICE,
    MODAL_CONTEXT_DEVICE_CONFIRMATION,
    MODAL_CONTEXT_NONE,
    MODAL_CONTEXT_USER,
} from './constants';
import {
    type CancelOnDisconnect,
    beginStakingDeviceCheck,
    closeModal,
    endStakingDeviceCheck,
    openModal,
    preserveModal,
    preserveModalOnTxTimeout,
    removePreserveModal,
} from './modalActions';

type ModalContent = ModalState & { preserve?: boolean; preserveOnTxTimeout?: boolean };
export type State = ModalContent & {
    stakingDeviceCheck?: { id: string; background?: ModalContent };
};

type DeviceContextWindowType =
    | DeviceButtonRequestCode
    | PROTO.WordRequestType
    | typeof UI_REQUESTS.REQUEST_PIN
    | typeof UI_REQUESTS.REQUEST_PASSPHRASE
    | typeof UI_EVENTS.PIN_INVALID
    | typeof UI_EVENTS.PASSPHRASE_ON_DEVICE;

export type ModalState =
    | { context: typeof MODAL_CONTEXT_NONE }
    | {
          context: typeof MODAL_CONTEXT_DEVICE;
          device: Device;
          windowType: DeviceContextWindowType;
          data?: UiRequestButtonData;
          requestId?: string;
      }
    | {
          context: typeof MODAL_CONTEXT_DEVICE_CONFIRMATION;
          windowType: typeof UI_REQUESTS.REQUEST_FEE;
          data?: UiRequestSelectFee['payload'];
          requestId?: string;
      }
    | {
          context: typeof MODAL_CONTEXT_DEVICE_CONFIRMATION;
          windowType: UiRequestConfirmation['payload']['view'];
          data?: undefined;
          requestId?: string;
      }
    | {
          context: typeof MODAL_CONTEXT_USER;
          payload: UserContextPayload;
          cancelOnDisconnect?: CancelOnDisconnect;
      };

export type ModalRootState = {
    modal: State;
};

const initialState: State = {
    context: MODAL_CONTEXT_NONE,
};

// The main process waits for this modal's answer before quitting; closing it from outside stalls the quit.
const isAutoStartBeforeQuitModal = (state: State): boolean =>
    state.context === MODAL_CONTEXT_USER && state.payload.type === 'auto-start-before-quit';

const reduceModal = (state: State, action: UnknownAction): State => {
    const requestId = typeof action.requestId === 'string' ? action.requestId : undefined;

    // device with context assigned to modal was disconnected
    if (deviceActions.deviceDisconnect.match(action)) {
        if (
            (state.context === MODAL_CONTEXT_DEVICE && action.payload.path === state.device.path) ||
            (state.context === MODAL_CONTEXT_USER &&
                !state.cancelOnDisconnect &&
                !isAutoStartBeforeQuitModal(state))
        ) {
            return initialState;
        }

        return state;
    }

    // assign device to modal context
    if (
        isUiRequestOfType(action, UI_REQUESTS.REQUEST_PIN, UI_REQUESTS.REQUEST_PASSPHRASE) ||
        isUiEventOfType(action, UI_EVENTS.PIN_INVALID, UI_EVENTS.PASSPHRASE_ON_DEVICE)
    ) {
        return {
            context: MODAL_CONTEXT_DEVICE,
            device: action.payload.device,
            windowType: action.type,
            preserve: state.preserve,
            requestId,
        };
    }

    if (isUiEventOfType(action, UI_EVENTS.BUTTON_REQUEST)) {
        // THP ButtonRequests handled separately in the `thpReducer`
        if (
            action.payload.name !== undefined &&
            isArrayMember(action.payload.name, THP_BUTTON_REQUESTS_NAMES)
        ) {
            return state;
        }

        return {
            context: MODAL_CONTEXT_DEVICE,
            device: action.payload.device,
            windowType: action.payload.code,
            data: action.payload.data,
            preserve: state.preserve,
        };
    }

    if (isUiEventOfType(action, UI_EVENTS.FIRMWARE_PROGRESS)) {
        // firmware update first sends UI_EVENTS.BUTTON_REQUEST. Clear it after first progress is received
        return initialState;
    }

    if (isUiRequestOfType(action, UI_REQUESTS.REQUEST_CONFIRMATION)) {
        return {
            context: MODAL_CONTEXT_DEVICE_CONFIRMATION,
            windowType: action.payload.view,
            preserve: state.preserve,
            requestId,
        };
    }

    if (isUiRequestOfType(action, UI_REQUESTS.REQUEST_WORD)) {
        return {
            context: MODAL_CONTEXT_DEVICE,
            device: action.payload.device,
            windowType: action.payload.type,
            preserve: state.preserve,
            requestId,
        };
    }

    if (isUiRequestOfType(action, UI_REQUESTS.REQUEST_FEE)) {
        return {
            context: MODAL_CONTEXT_DEVICE_CONFIRMATION,
            windowType: UI_REQUESTS.REQUEST_FEE,
            data: action.payload,
            preserve: state.preserve,
        };
    }

    if (openModal.match(action)) {
        return {
            context: MODAL_CONTEXT_USER,
            payload: action.payload,
            cancelOnDisconnect: action.meta?.cancelOnDisconnect,
            preserve: state.preserve,
        };
    }

    if (closeModal.match(action)) {
        return initialState;
    }

    if (isUiEventOfType(action, UI_EVENTS.CLOSE_UI_WINDOW)) {
        if (
            state.context === MODAL_CONTEXT_DEVICE ||
            state.context === MODAL_CONTEXT_DEVICE_CONFIRMATION
        ) {
            // preserveOnTxTimeout: timer cancelled signing — keep modal open to show expired state.
            if (state.preserveOnTxTimeout) {
                return { ...state, preserveOnTxTimeout: false };
            }

            // preserve: signing flow is about to replace this device modal with a user-context
            // modal (openDeferredModal). On desktop, CLOSE_UI_WINDOW arrives via IPC in a
            // separate event loop turn, so closing here causes a visible flash. Keep the modal
            // open but clear preserve so the next action can take over cleanly.
            if (state.preserve) {
                return { ...state, preserve: false };
            }

            return initialState;
        }

        return state.preserve || isAutoStartBeforeQuitModal(state) ? state : initialState;
    }

    if (preserveModal.match(action)) {
        return { ...state, preserve: true };
    }

    if (preserveModalOnTxTimeout.match(action)) {
        return { ...state, preserveOnTxTimeout: true };
    }

    if (removePreserveModal.match(action)) {
        return { ...state, preserve: false };
    }

    return state;
};

export const modalReducer = (state: State = initialState, action: UnknownAction): State => {
    const check = state.stakingDeviceCheck;

    if (beginStakingDeviceCheck.match(action)) {
        if (state.context === MODAL_CONTEXT_NONE || check) return state;

        return { ...state, stakingDeviceCheck: { id: action.payload } };
    }

    if (endStakingDeviceCheck.match(action)) {
        if (check?.id !== action.payload.id) return state;

        const { stakingDeviceCheck: _, ...origin } = state;

        if (action.payload.abandoned) return check.background ? origin : initialState;

        return check.background ?? origin;
    }

    if (
        check &&
        (isUiEventOfType(action, UI_EVENTS.CLOSE_UI_WINDOW) ||
            deviceActions.deviceDisconnect.match(action))
    ) {
        if (!check.background) {
            if (
                state.context === MODAL_CONTEXT_DEVICE &&
                (deviceActions.deviceDisconnect.match(action) || state.preserveOnTxTimeout)
            ) {
                return reduceModal(state, action);
            }

            return state;
        }
        if (
            deviceActions.deviceDisconnect.match(action) &&
            (state.context !== MODAL_CONTEXT_DEVICE || state.device.path !== action.payload.path)
        )
            return state;

        return { ...check.background, stakingDeviceCheck: { id: check.id } };
    }

    const next = reduceModal(state, action);
    if (
        check &&
        next !== state &&
        !next.stakingDeviceCheck &&
        (next.context === MODAL_CONTEXT_DEVICE ||
            next.context === MODAL_CONTEXT_DEVICE_CONFIRMATION)
    ) {
        const { stakingDeviceCheck: _, ...origin } = state;

        return {
            ...next,
            stakingDeviceCheck: { id: check.id, background: check.background ?? origin },
        };
    }

    return next;
};

export const selectModal = (state: ModalRootState) => state.modal;
export const selectModalContext = (state: ModalRootState) => state.modal.context;
export const selectHasActiveModal = (state: ModalRootState) =>
    selectModalContext(state) !== MODAL_CONTEXT_NONE;
export const selectIsDeviceInteractionModalActive = (state: ModalRootState) =>
    selectModalContext(state) === MODAL_CONTEXT_DEVICE ||
    selectModalContext(state) === MODAL_CONTEXT_DEVICE_CONFIRMATION;

export const selectUserContextModalPayload = (state: ModalRootState) =>
    state.modal.context === MODAL_CONTEXT_USER ? state.modal.payload : undefined;

export const selectIsTransactionReviewActive = (
    state: ModalRootState,
    decision: Promise<boolean>,
) => {
    const modal = selectUserContextModalPayload(state);

    return modal?.type === 'review-transaction' && modal.decision.promise === decision;
};

export const selectModalRequestId = (state: ModalRootState) =>
    state.modal.context === MODAL_CONTEXT_DEVICE ? state.modal.requestId : undefined;

export const selectModalType = (state: ModalRootState) => {
    if ('payload' in state.modal) {
        return state.modal.payload.type;
    }

    return undefined;
};

type ContextModal<Context extends ModalState['context']> = Extract<
    ModalState,
    { context: Context }
>;

type UserContextModal = ContextModal<typeof MODAL_CONTEXT_USER>['payload'];

export type UserContextModalType<Type extends UserContextModal['type']> = Extract<
    UserContextModal,
    { type: Type }
>;

export const selectRecoveryWordRequestInputType = (state: ModalRootState) => {
    if (state.modal.context !== MODAL_CONTEXT_DEVICE) {
        return null;
    }

    switch (state.modal.windowType) {
        case 'WordRequestType_Matrix6':
            return 6 as const;
        case 'WordRequestType_Matrix9':
            return 9 as const;
        case 'WordRequestType_Plain':
            return 'plain' as const;
        default:
            return null;
    }
};

export const selectDeviceContextWindowType = (state: ModalRootState) =>
    state.modal.context === MODAL_CONTEXT_DEVICE ? state.modal.windowType : undefined;
