import { useEffect, useEffectEvent, useRef } from 'react';

/**
 * Runs `onChange` inside an effect whenever `value` transitions after the initial mount,
 * without re-running when non-trigger values read by `onChange` update.
 */
export const useValueChangeEffect = <T>(
    value: T,
    onChange: (value: T, previousValue: T) => void,
    isEqual?: (value: T, previousValue: T) => boolean,
): void => {
    const previousValueRef = useRef(value);
    const handleValueChange = useEffectEvent(onChange);
    const checkIsEqual = useEffectEvent(isEqual ?? Object.is);

    useEffect(() => {
        const previousValue = previousValueRef.current;

        if (checkIsEqual(value, previousValue)) {
            return;
        }

        previousValueRef.current = value;
        handleValueChange(value, previousValue);
    }, [value]);
};
