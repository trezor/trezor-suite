import { Banner } from '@trezor/components';

import { useYieldVaultDetail } from './useYieldVaultDetail';
import { EarnRegionNotice } from '../../common/EarnRegionNotice';

export const YieldVaultDetailBanners = () => {
    const { messageSystem, isRegionRestricted, hasVaultPosition } = useYieldVaultDetail();

    return (
        <>
            {isRegionRestricted && !hasVaultPosition && <EarnRegionNotice />}
            {!isRegionRestricted && messageSystem.deposit.isDisabled && (
                <Banner
                    intent={messageSystem.deposit.variant}
                    description={messageSystem.deposit.content}
                />
            )}

            {messageSystem.withdraw.isDisabled && (
                <Banner
                    intent={messageSystem.withdraw.variant}
                    description={messageSystem.withdraw.content}
                />
            )}
        </>
    );
};
