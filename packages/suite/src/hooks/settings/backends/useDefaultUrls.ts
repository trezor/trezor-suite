import { useQuery } from '@suite-common/react-query';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { suiteQueryKeys } from '#src/constants/suite/queryKeys';

export const useDefaultUrls = (symbol: NetworkSymbol) =>
    useQuery({
        queryKey: suiteQueryKeys.defaultUrls(symbol).queryKey,
        queryFn: async () => {
            const result = await TrezorBlockchain.getDefaultBackend({ coin: symbol });

            if (!result.success) {
                throw new Error('Failed to get the default backend');
            }

            return result.payload?.url ?? [];
        },
        initialData: [],
    });
