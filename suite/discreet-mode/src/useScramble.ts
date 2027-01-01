import {
    createContext,
    useContext,
    useEffectEvent,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';

import { FRAME_COUNT, type ScrambleAnimation, createMask, createScramble } from './scramble';

export const ScrambleContext = createContext<ScrambleAnimation>(null);

export const useScramble = (value?: string | (() => string)) => {
    const animation = useContext(ScrambleContext);
    const [mask] = useState(createMask);
    const ref = useRef<HTMLSpanElement>(null);
    // Snapshot once per transition so rate updates cannot restart the animation.
    const readValue = useEffectEvent(() =>
        typeof value === 'function' ? value() : (value ?? mask),
    );

    useLayoutEffect(() => {
        const element = ref.current;
        if (!element) return;

        const original = animation ? readValue() : mask;
        const revealing = animation?.direction === 'reveal';
        const source = revealing ? mask : original;
        const next = animation && createScramble(source, revealing ? original : mask);

        // An existing mask means activation interrupted a reveal. Never flash the original.
        const freshActivation = animation?.direction === 'activate' && !element.firstChild;
        const initial = next && !freshActivation ? next(0) : source;
        const text = element.firstChild ?? element.appendChild(document.createTextNode(initial));
        if (text.nodeValue !== initial) text.nodeValue = initial;

        if (!animation || !next) return;

        return animation.subscribe(element, frame => {
            text.nodeValue = frame < FRAME_COUNT ? next(frame) : mask;
        });
    }, [animation, mask]);

    return ref;
};
