import { useEffect } from 'react';

import type { TimerangeCalendarProps } from './TimerangeCalendar';
import { TimerangeCalendarPlaceholder } from './TimerangeCalendarPlaceholder';

export type TimerangeCalendarLoadFailedProps = TimerangeCalendarProps & {
    onLoadFailure: () => void;
};

/**
 * Stand-in rendered when `TimerangeCalendar` fails to load. Re-arms the loader in an effect
 * (after commit, not inside the loader's rejection handler) so this mount keeps its reserved
 * placeholder across re-renders while the next mount retries.
 */
export const TimerangeCalendarLoadFailed = ({
    range,
    locale,
    onLoadFailure,
}: TimerangeCalendarLoadFailedProps) => {
    useEffect(() => {
        onLoadFailure();
    }, [onLoadFailure]);

    return <TimerangeCalendarPlaceholder startDate={range.startDate} locale={locale} />;
};
