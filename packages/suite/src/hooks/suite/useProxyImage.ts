import { useEffect, useRef } from 'react';

import { useQuery } from '@suite-common/react-query';
import { useCurrentRef } from '@trezor/react-utils';
import { IMAGE_PROXY_API_AUTH_BEARER, IMAGE_PROXY_API_URL } from '@trezor/urls';

import { suiteQueryKeys } from '#src/constants/suite/queryKeys';

/**
 * Load a remote image using proxy to preserve privacy of our users.
 * Display loadingComponent while the image is being fetched
 * Display fallbackComponent if the image fails to load
 */
export const useProxyImage = (src?: string) => {
    const abortControllersRef = useRef(new Map<string, AbortController>());
    const proxyImageQuery = useQuery({
        enabled: Boolean(src),
        ...suiteQueryKeys.proxyImage(src),
        queryFn: async ({ queryKey: [, , imageSrc] }) => {
            const abortController = new AbortController();

            abortControllersRef.current.set(imageSrc!, abortController);

            const res = await fetch(`${IMAGE_PROXY_API_URL}?url=${encodeURIComponent(imageSrc!)}`, {
                headers: {
                    Authorization: `Bearer ${IMAGE_PROXY_API_AUTH_BEARER}`,
                },
                signal: abortController.signal,
            });

            if (!res.ok) {
                throw new Error('Image fetch failed');
            }

            const blob = await res.blob();

            abortControllersRef.current.delete(imageSrc!);

            return URL.createObjectURL(blob);
        },
        staleTime: 24 * 60 * 60 * 1000,
    });
    const inProgressRef = useCurrentRef(proxyImageQuery.isLoading);

    useEffect(() => {
        if (!src) return;

        const inProgress = inProgressRef.current;
        const abortController = abortControllersRef.current.get(src);

        return () => {
            if (inProgress && abortController) {
                abortController.abort('Image fetch aborted on unmount.');
            }
        };
    }, [src, inProgressRef]);

    return proxyImageQuery;
};
