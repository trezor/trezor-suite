import { HiddenNumericalValue } from '@suite/discreet-mode';
import { Translation, type TranslationKey } from '@suite/intl';
import { selectIsDiscreteModeActive } from '@suite-common/discreet-mode';

import { useSelector } from '#src/hooks/suite/useSelector';

type DiscreetTranslationProps = {
    id: TranslationKey;
    discreetId: TranslationKey;
    values: Record<string, string | number>;
};

export const DiscreetTranslation = ({ id, discreetId, values }: DiscreetTranslationProps) => {
    const isDiscreetMode = useSelector(selectIsDiscreteModeActive);

    if (!isDiscreetMode) {
        return <Translation id={id} values={values} />;
    }

    const hiddenValues = Object.fromEntries(
        Object.entries(values).map(([key, value]) => [
            key,
            <HiddenNumericalValue key={key} value={value} />,
        ]),
    );

    return <Translation id={discreetId} values={hiddenValues} />;
};
