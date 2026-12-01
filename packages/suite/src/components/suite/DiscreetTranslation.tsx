import { HiddenPlaceholder } from '@suite/discreet-mode';
import { type TranslationFunction, useTranslation } from '@suite/intl';
import { splitNumericalSubstrings } from '@suite-common/discreet-mode';

type DiscreetTranslationProps = {
    id: Parameters<TranslationFunction>[0];
    values?: Parameters<TranslationFunction>[1];
};

/** Translation whose numbers are hidden in discreet mode, the rest of the text stays readable. */
export const DiscreetTranslation = ({ id, values }: DiscreetTranslationProps) => {
    const { translationString } = useTranslation();

    return splitNumericalSubstrings(translationString(id, values)).map(
        ({ text, isNumerical }, index) =>
            isNumerical ? <HiddenPlaceholder key={index} value={text} /> : text,
    );
};
