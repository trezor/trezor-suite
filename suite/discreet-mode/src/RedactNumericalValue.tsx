import { splitNumericalSubstrings, useShouldRedactNumbers } from '@suite-common/discreet-mode';

import { ScrambledValue } from './ScrambledValue';

type RedactNumbersProps = {
    value: string | number;
    /** Include compact suffixes, inequality signs and ellipses in a single mask. */
    wholeValue?: boolean;
};

export const RedactNumericalValue = ({ value, wholeValue }: RedactNumbersProps) => {
    const shouldRedactNumbers = useShouldRedactNumbers();

    if (!shouldRedactNumbers) return value;
    if (wholeValue) return <ScrambledValue value={String(value)} />;

    const parts = splitNumericalSubstrings(String(value));

    return parts.map(({ text, isNumerical }, index) =>
        isNumerical ? <ScrambledValue key={index} value={text} /> : text,
    );
};
