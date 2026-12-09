import { useQuery } from '@suite-common/react-query';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { suiteQueryKeys } from '#src/constants/suite/queryKeys';

export const useDefaultUrls = (symbol: NetworkSymbol) =>
    useQuery({
        ...suiteQueryKeys.defaultUrls(symbol),
        initialData: [],
    });
