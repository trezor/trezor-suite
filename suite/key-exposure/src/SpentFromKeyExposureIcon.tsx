import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';

import { KeyExposureIcon } from './KeyExposureIcon';
import { useSendExposedCoins } from './useSendExposedCoins';

type SpentFromKeyExposureIconProps = {
    account: Account;
    tooltipId: TranslationKey;
    /** False where the icon sits inside another button or on the send form itself. */
    isActionable: boolean;
    'data-testid': string;
};

const ActionableIcon = ({
    account,
    tooltipId,
    'data-testid': dataTestId,
}: Omit<SpentFromKeyExposureIconProps, 'isActionable'>) => {
    const sendExposedCoins = useSendExposedCoins(account);
    const { translationString } = useTranslation();

    return (
        <KeyExposureIcon
            exposure="spent-from"
            tooltip={
                <>
                    <Translation id={tooltipId} /> <Translation id="TR_KEY_EXPOSURE_SEND_HINT" />
                </>
            }
            ariaLabel={translationString(tooltipId)}
            onClick={sendExposedCoins}
            data-testid={dataTestId}
        />
    );
};

/** The warning icon for coins whose address has been spent from; spending them protects them. */
export const SpentFromKeyExposureIcon = ({
    isActionable,
    ...props
}: SpentFromKeyExposureIconProps) => {
    const { translationString } = useTranslation();

    if (isActionable) return <ActionableIcon {...props} />;

    return (
        <KeyExposureIcon
            exposure="spent-from"
            tooltip={<Translation id={props.tooltipId} />}
            ariaLabel={translationString(props.tooltipId)}
            data-testid={props['data-testid']}
        />
    );
};
