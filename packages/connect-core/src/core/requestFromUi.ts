import type { UiRequestMessage } from '@trezor/connect-common';

import type { PromptResult } from '../types/idevice';

type RequestFromUiContext = {
    sendCoreMessage: (message: UiRequestMessage) => void;
};

type RequestFromUiParams<TPayload> = {
    uiPromise: { id: string; promise: Promise<{ payload: TPayload }> };
    request: UiRequestMessage;
    callback: (result: PromptResult<TPayload>) => void;
};

// Asks the UI for the input a device prompt needs and passes the answer to the prompt's callback.
export const requestFromUi = async <TPayload>(
    { sendCoreMessage }: RequestFromUiContext,
    { uiPromise, request, callback }: RequestFromUiParams<TPayload>,
) => {
    sendCoreMessage(request);

    try {
        const { payload } = await uiPromise.promise;
        if (payload == null) {
            callback({ success: false, error: new Error(`${uiPromise.id} missing payload`) });
        } else {
            callback({ success: true, payload });
        }
    } catch (error) {
        callback({ success: false, error });
    }
};
