import { type WebContents } from 'electron';
import { EventEmitter } from 'events';

import { installNavigationLock } from './navigationLock';

const WEB_CONTENTS_ID = 7;
const NAVIGATION_URL = 'https://example.com/';

const setup = ({ isInAppBrowser = false } = {}) => {
    const contents = Object.assign(new EventEmitter(), { id: WEB_CONTENTS_ID });
    const deps = {
        isInAppBrowser: jest.fn(() => isInAppBrowser),
        logger: { error: jest.fn() },
    };
    installNavigationLock(contents as unknown as Pick<WebContents, 'id' | 'on'>, deps);

    return { contents, deps };
};

const createEvent = () => ({ preventDefault: jest.fn() });

describe(installNavigationLock.name, () => {
    it.each(['will-navigate'])('prevents %s', eventName => {
        const { contents, deps } = setup();
        const event = createEvent();

        contents.emit(eventName, event, NAVIGATION_URL);

        expect(event.preventDefault).toHaveBeenCalledTimes(1);
        expect(deps.isInAppBrowser).toHaveBeenCalledWith(WEB_CONTENTS_ID);
        expect(deps.logger.error).toHaveBeenCalledWith(
            'electron',
            `Prevented unexpected redirect to: ${NAVIGATION_URL}`,
        );
    });

    it.each(['will-navigate'])('allows %s in the in-app browser', eventName => {
        const { contents, deps } = setup({ isInAppBrowser: true });
        const event = createEvent();

        contents.emit(eventName, event, NAVIGATION_URL);

        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(deps.logger.error).not.toHaveBeenCalled();
    });

    // Documents the current gap: a server redirect and a subframe navigation do not fire
    // will-navigate, so the lock does not block them.
    it('does not prevent will-redirect', () => {
        const { contents } = setup();
        const event = createEvent();

        contents.emit('will-redirect', event, NAVIGATION_URL);

        expect(event.preventDefault).not.toHaveBeenCalled();
    });

    it('does not prevent will-frame-navigate of a subframe', () => {
        const { contents } = setup();
        const details = { ...createEvent(), isMainFrame: false, url: NAVIGATION_URL };

        contents.emit('will-frame-navigate', details);

        expect(details.preventDefault).not.toHaveBeenCalled();
    });
});
