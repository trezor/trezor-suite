import { HiddenNumericalValue } from '@suite/discreet-mode';
import { Translation, type TranslationKey } from '@suite/intl';
import { selectIsDiscreteModeActive } from '@suite-common/discreet-mode';
import { type TronResourceType } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';

const GAIN_LABEL: Record<TronResourceType, TranslationKey> = {
    bandwidth: 'TR_EARN_TRON_BANDWIDTH',
    energy: 'TR_EARN_TRON_ENERGY',
};

const REDUCTION_LABEL: Record<TronResourceType, TranslationKey> = {
    bandwidth: 'TR_EARN_TRON_BANDWIDTH_REDUCTION',
    energy: 'TR_EARN_TRON_ENERGY_REDUCTION',
};

const DISCREET_LABEL: Record<TronResourceType, TranslationKey> = {
    bandwidth: 'TR_EARN_TRON_BANDWIDTH_DISCREET',
    energy: 'TR_EARN_TRON_ENERGY_DISCREET',
};

type TronResourceAmountProps = {
    resourceType: TronResourceType;
    count: number;
    isReduction?: boolean;
};

export const TronResourceAmount = ({
    resourceType,
    count,
    isReduction = false,
}: TronResourceAmountProps) => {
    const isDiscreetMode = useSelector(selectIsDiscreteModeActive);
    const label = isReduction ? REDUCTION_LABEL : GAIN_LABEL;

    if (!isDiscreetMode || count === 0) {
        return <Translation id={label[resourceType]} values={{ count }} />;
    }

    return (
        <Translation
            id={DISCREET_LABEL[resourceType]}
            values={{
                amount: (
                    <>
                        {isReduction ? '-' : '+'}
                        <HiddenNumericalValue value={count} />
                    </>
                ),
            }}
        />
    );
};
