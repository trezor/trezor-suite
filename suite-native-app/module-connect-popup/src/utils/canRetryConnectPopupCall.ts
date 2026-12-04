import { type ConnectPopupCall } from '@suite-common/connect-popup';

/** Whether the popup screen offers Retry, which runs the failed call again on the wallet picked. */
export const canRetryConnectPopupCall = (popupCall: ConnectPopupCall | undefined) =>
    popupCall?.state === 'call-error' &&
    ['Device_Disconnected', 'Device_NotFound'].includes(popupCall.error.code);
