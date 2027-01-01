import { DISCREET_PLACEHOLDER } from '@suite-common/discreet-mode';

import { ScrambledValue } from './ScrambledValue';

type AmountMaskProps = {
    getValue: () => string;
    template: string;
};

// The formatter knows where its ticker ends, even when the ticker itself contains digits.
export const AmountMask = ({ getValue, template }: AmountMaskProps) => {
    const start = template.indexOf(DISCREET_PLACEHOLDER);

    const suffix = template.slice(start + DISCREET_PLACEHOLDER.length);

    return (
        <>
            {template.slice(0, start)}
            <ScrambledValue
                value={() => getValue().slice(start, suffix ? -suffix.length : undefined)}
            />
            {suffix}
        </>
    );
};
