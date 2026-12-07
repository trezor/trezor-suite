import { useQuery } from '@suite-common/react-query';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { suiteQueryKeys } from '#src/constants/suite/queryKeys';

export const useDefaultUrls = (symbol: NetworkSymbol) =>
    useQuery({
        ...suiteQueryKeys.defaultUrls(symbol),
        queryFn: async ({ queryKey: [, , networkSymbol] }) => {
            const result = await TrezorBlockchain.getDefaultBackend({ coin: networkSymbol });

            if (!result.success) {
                throw new Error('Failed to get the default backend');
            }

            return result.payload?.url ?? [];
        },
        initialData: [],
    });
