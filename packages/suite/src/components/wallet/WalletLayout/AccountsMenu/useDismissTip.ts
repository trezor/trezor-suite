import { useEffect, useRef } from 'react';

import { useOnClickOutside } from '@trezor/react-utils';

type UseDismissTipParams = { isShown: boolean; onDismiss: () => void };

/** Closes a sidebar tip with Escape or a click outside. Attach the ref to its content. */
export const useDismissTip = ({ isShown, onDismiss }: UseDismissTipParams) => {
    const tipRef = useRef<HTMLDivElement>(null);
    useOnClickOutside(isShown ? [tipRef] : [], onDismiss);

    useEffect(() => {
        if (!isShown) return;

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onDismiss();
        };
        document.addEventListener('keydown', onKeyDown);

        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isShown, onDismiss]);

    return tipRef;
};
