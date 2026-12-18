import { useEffect, useEffectEvent } from 'react';

import { KEYBOARD_CODE } from '@trezor/components';

/** Calls back on CMD/CTRL + K, wherever the focus is. */
export const useGlobalSearchShortcut = (onShortcut: () => void) => {
    const handleShortcut = useEffectEvent(onShortcut);

    useEffect(() => {
        const listener = (event: KeyboardEvent) => {
            const isModifierOnly =
                (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey;

            if (isModifierOnly && event.code === KEYBOARD_CODE.KEY_K) {
                event.preventDefault();
                handleShortcut();
            }
        };

        // The capture phase, so that no focused field or dropdown can swallow the shortcut.
        window.addEventListener('keydown', listener, { capture: true });

        return () => window.removeEventListener('keydown', listener, { capture: true });
    }, []);
};
