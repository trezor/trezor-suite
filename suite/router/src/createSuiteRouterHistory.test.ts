import { createMemoryHistory } from 'history';

import { createSuiteRouterHistory } from './createSuiteRouterHistory';
import { type PathString } from './router';

const HOME: PathString = '/';
const EARN: PathString = '/earn';
const SETTINGS: PathString = '/settings';

const setup = () => createSuiteRouterHistory({ history: createMemoryHistory() });

describe(createSuiteRouterHistory.name, () => {
    it('offers no step on the entry Suite was opened on', () => {
        const suiteRouterHistory = setup();

        expect(suiteRouterHistory.canGoBack()).toBe(false);
        expect(suiteRouterHistory.canGoForward()).toBe(false);
        expect(suiteRouterHistory.back()).toBe(false);
        expect(suiteRouterHistory.forward()).toBe(false);
    });

    it('goes forward to the entry a back has left', () => {
        const suiteRouterHistory = setup();

        suiteRouterHistory.navigate({ pathname: EARN });
        suiteRouterHistory.navigate({ pathname: SETTINGS });

        expect(suiteRouterHistory.canGoForward()).toBe(false);
        expect(suiteRouterHistory.back()).toBe(true);
        expect(suiteRouterHistory.getLocation().pathname).toBe(EARN);
        expect(suiteRouterHistory.canGoBack()).toBe(true);
        expect(suiteRouterHistory.canGoForward()).toBe(true);

        expect(suiteRouterHistory.forward()).toBe(true);
        expect(suiteRouterHistory.getLocation().pathname).toBe(SETTINGS);
        expect(suiteRouterHistory.canGoForward()).toBe(false);
    });

    it('has nothing to go forward to after navigating from an earlier entry', () => {
        const suiteRouterHistory = setup();

        suiteRouterHistory.navigate({ pathname: EARN });
        suiteRouterHistory.navigate({ pathname: SETTINGS });
        suiteRouterHistory.back();
        suiteRouterHistory.back();
        suiteRouterHistory.navigate({ pathname: HOME });

        expect(suiteRouterHistory.canGoForward()).toBe(false);
        expect(suiteRouterHistory.forward()).toBe(false);
    });

    it('keeps the position of an entry that is replaced', () => {
        const suiteRouterHistory = setup();

        suiteRouterHistory.navigate({ pathname: EARN });
        suiteRouterHistory.navigate({ pathname: SETTINGS });
        suiteRouterHistory.back();
        suiteRouterHistory.replace({ pathname: HOME });

        expect(suiteRouterHistory.canGoBack()).toBe(true);
        expect(suiteRouterHistory.canGoForward()).toBe(true);
    });
});
