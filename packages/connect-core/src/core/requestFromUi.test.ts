import { UI_REQUESTS, UI_RESPONSE, createUiRequestMessage } from '@trezor/connect-common';

import { requestFromUi } from './requestFromUi';
import { createUiPromiseManager } from '../utils/uiPromiseManager';

const requestConfirmation = () => {
    const uiPromises = createUiPromiseManager();
    const uiPromise = uiPromises.create(UI_RESPONSE.RECEIVE_CONFIRMATION);
    const { requestId } = uiPromise;
    const request = createUiRequestMessage(
        UI_REQUESTS.REQUEST_CONFIRMATION,
        { view: 'no-backup' },
        { requestId },
    );
    const sendCoreMessage = jest.fn();
    const callback = jest.fn();
    const finished = requestFromUi({ sendCoreMessage }, { uiPromise, request, callback });

    return { uiPromises, requestId, request, sendCoreMessage, callback, finished };
};

describe('requestFromUi', () => {
    it('sends the request and passes the answer to the callback', async () => {
        const { uiPromises, requestId, request, sendCoreMessage, callback, finished } =
            requestConfirmation();

        uiPromises.resolve({ type: UI_RESPONSE.RECEIVE_CONFIRMATION, payload: true, requestId });
        await finished;

        expect(sendCoreMessage.mock.calls).toEqual([[request]]);
        expect(callback.mock.calls).toEqual([[{ success: true, payload: true }]]);
    });

    it('answers with an error when the payload is missing', async () => {
        const { uiPromises, requestId, callback, finished } = requestConfirmation();

        // @ts-expect-error The type requires a payload, but the UI can send a response without it.
        uiPromises.resolve({ type: UI_RESPONSE.RECEIVE_CONFIRMATION, requestId });
        await finished;

        expect(callback.mock.calls).toEqual([
            [{ success: false, error: new Error('ui-receive_confirmation missing payload') }],
        ]);
    });
});
