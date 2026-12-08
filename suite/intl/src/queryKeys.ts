import type { Locale } from '@suite-common/locale';
import { createQueryKeys } from '@suite-common/react-query';

import { loadDateFnsLocale } from './loadDateFnsLocale';
import { loadIntlMessages } from './loadIntlMessages';

export const intlQueryKeys = createQueryKeys('intl', {
    // A locale module never changes once its chunk is loaded, so it is cached forever rather than
    // refetched on focus/reconnect the way the provider defaults would.
    dateFnsLocale: (locale: Locale) => ({
        queryKey: [locale],
        queryFn: () => loadDateFnsLocale(locale),
        staleTime: Infinity,
        gcTime: Infinity,
    }),
    // A catalog never changes once its chunk is loaded either. A failed load has no data, so it
    // is still retried and refetched on reconnect.
    messages: (locale: Locale) => ({
        queryKey: [locale],
        queryFn: () => loadIntlMessages(locale),
        staleTime: Infinity,
        gcTime: Infinity,
    }),
});
