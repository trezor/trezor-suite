import { type Locale } from '@suite-common/locale';
import { keepPreviousData, useQuery } from '@suite-common/react-query';

import enMessages from '../../translations/en-US.json';
import { BUNDLED_LOCALE, type IntlMessages } from '../loadIntlMessages';
import { intlQueryKeys } from '../queryKeys';

/**
 * Returns the react-intl catalog of the locale: the bundled English one synchronously, any other
 * one once its chunk has loaded, with the previous catalog (English at first) shown until then.
 */
export const useIntlMessages = (locale: Locale): IntlMessages => {
    const { data: messages } = useQuery({
        ...intlQueryKeys.messages(locale),
        // The English query starts resolved with the bundled catalog, so it never fetches and
        // the first render of the default locale is not followed by a second one.
        initialData: locale === BUNDLED_LOCALE ? enMessages : undefined,
        // Keep the current catalog on screen while the next locale's chunk loads.
        placeholderData: keepPreviousData,
    });

    return messages ?? enMessages;
};
