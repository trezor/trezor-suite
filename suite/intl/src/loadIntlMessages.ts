import { type Locale } from '@suite-common/locale';

import enMessages from '../translations/en-US.json';

export type IntlMessages = Record<string, string>;

// The English catalog is part of the bundle, while every other locale is a lazy chunk.
export const BUNDLED_LOCALE: Locale = 'en-US';

/**
 * Loads the translation chunk of a locale and merges it over the bundled English catalog, so
 * strings that are not translated yet fall back to English. A chunk that cannot be fetched
 * rejects, so the query retries and refetches on reconnect instead of caching English for the
 * rest of the session.
 */
export const loadIntlMessages = async (locale: Locale): Promise<IntlMessages> => {
    if (locale === BUNDLED_LOCALE) {
        return enMessages;
    }

    const localizedMessages: IntlMessages = (
        await import(
            /* webpackChunkName: "translations/[request]" */ `../translations/${locale}.json`
        )
    ).default;

    return { ...enMessages, ...localizedMessages };
};
