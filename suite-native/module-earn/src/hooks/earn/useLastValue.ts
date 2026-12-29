import { useState } from 'react';

// The latest value that was not null: what a screen keeps showing once its source moved on.
export const useLastValue = <T>(value: T | null): T | null => {
    const [lastValue, setLastValue] = useState(value);

    if (value !== null && value !== lastValue) {
        setLastValue(value);
    }

    return value ?? lastValue;
};
