import { type Account } from '@suite-common/wallet-types';

import { SpentFromKeyExposureIcon } from './SpentFromKeyExposureIcon';
import { TaprootKeyExposureIcon } from './TaprootKeyExposureIcon';
import { useAccountKeyExposure } from './useKeyExposure';

type AccountKeyExposureIconProps = {
    account: Account;
    /** False where the icon sits inside another button or on the send form itself. */
    isActionable: boolean;
};

/** Marks an account that holds coins on addresses whose public key is already on chain. */
export const AccountKeyExposureIcon = ({ account, isActionable }: AccountKeyExposureIconProps) => {
    const summary = useAccountKeyExposure(account);

    if (!summary) return null;

    if (summary.tier === 'key-visible') {
        return <TaprootKeyExposureIcon data-testid="@account/key-exposure" />;
    }

    return (
        <SpentFromKeyExposureIcon
            account={account}
            tooltipId="TR_KEY_EXPOSURE_ACCOUNT_TOOLTIP"
            isActionable={isActionable}
            data-testid="@account/key-exposure"
        />
    );
};
