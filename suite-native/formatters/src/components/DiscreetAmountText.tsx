import { useDiscreetMode, useShouldRedactNumbers } from '@suite-common/discreet-mode';
import { Discreet } from '@suite-native/atoms';

import { type DiscreetMode } from '../types';
import { AmountText, type AmountTextProps } from './AmountText';
import { DiscreetNumberPlaceholder } from './DiscreetNumberPlaceholder';

type DiscreetAmountTextProps = AmountTextProps & {
    discreetMode?: DiscreetMode;
};

export const DiscreetAmountText = ({
    discreetMode = 'auto',
    color = 'contentPrimary',
    ...textProps
}: DiscreetAmountTextProps) => {
    const { isDiscreetMode } = useDiscreetMode();
    const isRedactedByParent = useShouldRedactNumbers({ strict: false });

    const text = <AmountText color={color} {...textProps} />;

    if (!isDiscreetMode || isRedactedByParent || discreetMode === 'disabled') {
        return text;
    }

    if (discreetMode === 'inline') {
        return <DiscreetNumberPlaceholder variant={textProps.variant} color={color} />;
    }

    return <Discreet>{text}</Discreet>;
};
