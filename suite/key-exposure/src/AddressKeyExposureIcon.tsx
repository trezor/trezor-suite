import { type Account } from '@suite-common/wallet-types';

import { SpentFromKeyExposureIcon } from './SpentFromKeyExposureIcon';
import { TaprootKeyExposureIcon } from './TaprootKeyExposureIcon';
import { useExposedAddressSummaries } from './useKeyExposure';

type AddressKeyExposureIconProps = {
    account: Account;
    address: string;
    /** False on the send form, which reads its draft only on mount. */
    isActionable?: boolean;
};

/** Marks an address that still holds coins although its public key is already on chain. */
export const AddressKeyExposureIcon = ({
    account,
    address,
    isActionable = true,
}: AddressKeyExposureIconProps) => {
    const summaries = useExposedAddressSummaries(account);
    const exposure = summaries.find(summary => summary.address === address)?.exposure;
    const dataTestId = `@address/${address}/key-exposure`;

    if (exposure === undefined) return null;

    if (exposure === 'key-visible') {
        return <TaprootKeyExposureIcon data-testid={dataTestId} />;
    }

    return (
        <SpentFromKeyExposureIcon
            account={account}
            tooltipId="TR_KEY_EXPOSURE_ADDRESS_TOOLTIP"
            isActionable={isActionable}
            data-testid={dataTestId}
        />
    );
};
