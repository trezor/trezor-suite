import {
    splitNumericalSubstrings,
    useDiscreetMode,
    useShouldRedactNumbers,
} from '@suite-common/discreet-mode';
import { type TextProps } from '@suite-native/atoms';
import { type Translate, useTranslate } from '@suite-native/intl';

import { DiscreetNumberPlaceholder } from './DiscreetNumberPlaceholder';

type DiscreetTranslationProps = Pick<TextProps, 'variant' | 'color'> & {
    id: Parameters<Translate>[0];
    values?: Parameters<Translate>[1];
};

/** Translation whose numbers are hidden in discreet mode, the rest of the text stays readable. */
export const DiscreetTranslation = ({ id, values, ...textProps }: DiscreetTranslationProps) => {
    const { translate } = useTranslate();
    const { isDiscreetMode } = useDiscreetMode();
    const isRedactedByParent = useShouldRedactNumbers({ strict: false });
    const translation = translate(id, values);

    if (!isDiscreetMode && !isRedactedByParent) {
        return translation;
    }

    return splitNumericalSubstrings(translation).map(({ text, isNumerical }, index) =>
        isNumerical ? <DiscreetNumberPlaceholder key={index} {...textProps} /> : text,
    );
};
