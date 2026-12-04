import { useMemo } from 'react';

import { useFreshRef } from '@trezor/react-utils';

import { IframeProps, SANDBOX_OPTIONS, type UnknownIframeProps } from '../schemas';

export function useParseIframeProps({ src, sandbox, referrerPolicy }: UnknownIframeProps) {
    const sandboxRef = useFreshRef(sandbox);

    return useMemo(() => {
        const parsedResult = IframeProps.fromUnknown({
            src,
            sandbox: sandboxRef.current,
            referrerPolicy,
        });

        if (!parsedResult.ok) {
            console.error(parsedResult.error);

            return null;
        }

        const parsed = parsedResult.value;

        return {
            src: parsed.src,
            sandbox: (parsed.sandbox ?? SANDBOX_OPTIONS).join(' '),
            referrerPolicy: parsed.referrerPolicy ?? 'no-referrer',
        };
    }, [src, sandboxRef, referrerPolicy]);
}
