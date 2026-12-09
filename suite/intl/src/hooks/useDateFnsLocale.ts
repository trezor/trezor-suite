import { type Locale as SuiteLocale } from '@suite-common/locale';
import { useQuery } from '@suite-common/react-query';

import { intlQueryKeys } from '../queryKeys';

export const useDateFnsLocale = (locale: SuiteLocale) => {
    const { data: dateFnsLocale } = useQuery(intlQueryKeys.dateFnsLocale(locale));

    return dateFnsLocale;
};
