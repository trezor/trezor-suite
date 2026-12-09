import { useQuery } from '@suite-common/react-query';

import { suiteQueryKeys } from '#src/constants/suite/queryKeys';

/**
 * Load a remote image using proxy to preserve privacy of our users.
 * Display loadingComponent while the image is being fetched
 * Display fallbackComponent if the image fails to load
 * The fetch is aborted once no component shows the image any more.
 */
export const useProxyImage = (src?: string) => useQuery(suiteQueryKeys.proxyImage(src));
