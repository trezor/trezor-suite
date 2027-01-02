import { BTC_LOCKTIME_VALUE } from '@suite-common/wallet-constants';

const UTC_DATETIME_REGEX =
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: (\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/;

/**
 * Parses datetime in UTC from one of the following formats:
 * - dd/MM/yyyy
 * - dd/MM/yyyy HH:mm
 * - dd/MM/yyyy HH:mm:ss
 * If a component is omitted, it is assumed to be zero.
 *
 * @param {string} input
 * @returns {Date | undefined}
 */
export const parseUTCdatetime = (input: string): Date | undefined => {
    const match = UTC_DATETIME_REGEX.exec(input);
    if (!match) return undefined;

    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    const hours = match[4] ? Number(match[4]) : 0;
    const minutes = match[5] ? Number(match[5]) : 0;
    const seconds = match[6] ? Number(match[6]) : 0;

    if (hours > 23 || minutes > 59 || seconds > 59) return undefined;

    const date = new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));
    if (
        Number.isNaN(date.getTime()) ||
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return undefined;
    }

    return date;
};

export const datetimeToLocktime = (input: string | undefined): number | undefined => {
    if (input === undefined) return undefined;
    const datetime = parseUTCdatetime(input);
    if (datetime === undefined) return undefined;
    const timestamp = Math.floor(datetime.getTime() / 1000);

    return BTC_LOCKTIME_VALUE <= timestamp && timestamp <= 0xffffffff ? timestamp : undefined;
};
