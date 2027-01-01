import {
    FETCH_CHECK_INTERVAL_IN_MS,
    FETCH_CHECK_INTERVAL_IN_MS_MOBILE,
    messageSystemInitialState,
} from '@suite-common/message-system-core';

import { createLocalMessageSystemService } from './createLocalMessageSystemService';

describe('local message service composition', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    it('schedules independent desktop and mobile checks only after startup', async () => {
        const schedule = jest.spyOn(global, 'setInterval');
        const desktop = createLocalMessageSystemService({ isMobile: false });
        const mobile = createLocalMessageSystemService({ isMobile: true });
        expect(schedule).not.toHaveBeenCalled();

        const initial = { ...messageSystemInitialState, timestamp: Date.now() };
        await desktop.start(initial, jest.fn());
        await mobile.start(initial, jest.fn());
        expect(schedule).toHaveBeenCalledWith(expect.any(Function), FETCH_CHECK_INTERVAL_IN_MS);
        expect(schedule).toHaveBeenCalledWith(
            expect.any(Function),
            FETCH_CHECK_INTERVAL_IN_MS_MOBILE,
        );

        desktop.reset();
        expect(jest.getTimerCount()).toBe(1);
        mobile.reset();
        expect(jest.getTimerCount()).toBe(0);
    });
});
