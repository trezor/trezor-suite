import { HiddenPlaceholder } from './HiddenPlaceholder';
import { RedactNumericalValue } from './RedactNumericalValue';

type HiddenNumericalValueProps = {
    value: string | number;
};

export const HiddenNumericalValue = ({ value }: HiddenNumericalValueProps) => (
    <HiddenPlaceholder>
        <RedactNumericalValue value={value} />
    </HiddenPlaceholder>
);
