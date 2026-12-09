import { type WebContents } from 'electron';
import { EventEmitter } from 'events';

import { installNavigationLock } from './navigationLock';

const WEB_CONTENTS_ID = 7;
const NAVIGATION_URL = 'https://example.com/';
const APP_URL = 'file:///app/index.html';

const setup = ({ isInAppBrowser = false } = {}) => {
    const contents = Object.assign(new EventEmitter(), {
        id: WEB_CONTENTS_ID,
        getURL: () => APP_URL,
    });
    const deps = {
        isInAppBrowser: jest.fn(() => isInAppBrowser),
        logger: { error: jest.fn() },
    };
    installNavigationLock(contents as unknown as Pick<WebContents, 'id' | 'on' | 'getURL'>, deps);

    return { contents, deps };
};

const createEvent = () => ({ preventDefault: jest.fn() });

describe(installNavigationLock.name, () => {
    it.each(['will-navigate', 'will-redirect'])('prevents %s', eventName => {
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

    it.each(['will-navigate', 'will-redirect'])('allows %s in the in-app browser', eventName => {
        const { contents, deps } = setup({ isInAppBrowser: true });
        const event = createEvent();

        contents.emit(eventName, event, NAVIGATION_URL);

        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(deps.logger.error).not.toHaveBeenCalled();
    });

    it('prevents will-frame-navigate of a subframe', () => {
        const { contents } = setup();
        const details = { ...createEvent(), isMainFrame: false, url: NAVIGATION_URL };

        contents.emit('will-frame-navigate', details);

        expect(details.preventDefault).toHaveBeenCalledTimes(1);
    });

    it('allows will-frame-navigate of a subframe in the in-app browser', () => {
        const { contents } = setup({ isInAppBrowser: true });
        const details = { ...createEvent(), isMainFrame: false, url: NAVIGATION_URL };

        contents.emit('will-frame-navigate', details);

        expect(details.preventDefault).not.toHaveBeenCalled();
    });
});
