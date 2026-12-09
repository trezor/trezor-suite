import { useQuery } from '@suite-common/react-query';

import { txSimulationQueryKeys } from '../queryKeys';

export const useDappScan = (url?: string) =>
    useQuery({
        ...txSimulationQueryKeys.dappScan(url),
        enabled: Boolean(url),
    });
