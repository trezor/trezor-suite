import type { Locale } from '@suite-common/locale';
import { createQueryKeys } from '@suite-common/react-query';

export const intlQueryKeys = createQueryKeys('intl', {
    dateFnsLocale: (locale: Locale) => [locale],
    messages: (locale: Locale) => [locale],
});
