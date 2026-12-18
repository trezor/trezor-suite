import { isSenderFrameDestroyed } from './isSenderFrameDestroyed';
import type { ElectronIpcMainInvokeEvent } from './types';

const createIpcEvent = (destroyed?: boolean): ElectronIpcMainInvokeEvent => {
    const senderFrame =
        destroyed === undefined
            ? null
            : { url: 'file:///index.html', isDestroyed: () => destroyed };

    return { senderFrame, sender: { mainFrame: senderFrame } };
};

describe(isSenderFrameDestroyed.name, () => {
    it('returns true when senderFrame is missing', () => {
        expect(isSenderFrameDestroyed({ ipcEvent: createIpcEvent() })).toBe(true);
    });

    it('returns false when senderFrame exists and is not destroyed', () => {
        expect(isSenderFrameDestroyed({ ipcEvent: createIpcEvent(false) })).toBe(false);
    });

    it('returns true when senderFrame exists and is destroyed', () => {
        expect(isSenderFrameDestroyed({ ipcEvent: createIpcEvent(true) })).toBe(true);
    });
});
