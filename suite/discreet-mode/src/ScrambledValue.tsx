import styled from 'styled-components';

import { useTranslation } from '@suite/intl';

import { useScramble } from './useScramble';

const Glyphs = styled.span`
    font-family: 'TT Satoshi', 'Suite Mask', sans-serif;
    white-space: nowrap;
    user-select: none;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
`;

type ScrambledValueProps = {
    value?: string | (() => string);
};

export const ScrambledValue = ({ value }: ScrambledValueProps) => {
    const { translationString } = useTranslation();
    const ref = useScramble(value);

    return (
        <Glyphs role="img" aria-label={translationString('TR_HIDDEN')}>
            <span aria-hidden="true" ref={ref} />
        </Glyphs>
    );
};
