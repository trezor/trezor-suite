import { Translation, useTranslation } from '@suite/intl';

import { KeyExposureIcon } from './KeyExposureIcon';

type TaprootKeyExposureIconProps = {
    'data-testid': string;
};

/** Nothing within a taproot account changes its exposure, so this icon only explains. */
export const TaprootKeyExposureIcon = ({
    'data-testid': dataTestId,
}: TaprootKeyExposureIconProps) => {
    const { translationString } = useTranslation();

    return (
        <KeyExposureIcon
            exposure="key-visible"
            tooltip={<Translation id="TR_KEY_EXPOSURE_TAPROOT_TOOLTIP" />}
            ariaLabel={translationString('TR_KEY_EXPOSURE_TAPROOT_TOOLTIP')}
            data-testid={dataTestId}
        />
    );
};
