import { Translation, useTranslation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { Button, IconButton } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';

import { useSelector } from '#src/hooks/suite/useSelector';

type EarnHowItWorksButtonProps = {
    isCompact: boolean;
    isDisabled?: boolean;
    onClick: () => void;
    'data-testid': string;
};

export const EarnHowItWorksButton = ({
    isCompact,
    isDisabled,
    onClick,
    'data-testid': dataTestId,
}: EarnHowItWorksButtonProps) => {
    const { translationString } = useTranslation();
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    if (isRegionRestricted) return null;

    const label = <Translation id="TR_EARN_HOW_IT_WORKS" />;

    return isCompact ? (
        <IconButton
            icon={InfoIcon}
            intent="neutral"
            priority="secondary"
            size="large"
            aria-label={translationString('TR_EARN_HOW_IT_WORKS')}
            onClick={onClick}
            isDisabled={isDisabled}
            data-testid={dataTestId}
            tooltip={{ content: label }}
        />
    ) : (
        <Button
            intent="neutral"
            priority="secondary"
            onClick={onClick}
            isDisabled={isDisabled}
            data-testid={dataTestId}
        >
            {label}
        </Button>
    );
};
