import { Translation } from '@suite/intl';
import { IconCircle } from '@trezor/components';
import { PiggyBankFilledIcon } from '@trezor/icons';

import {
    AssetItemIdentityLayout,
    type AssetItemIdentityLayoutProps,
} from './AssetItemIdentityLayout';
import { ASSET_ITEM_ICON_SIZE } from './assetItemConstants';

export type AssetItemStakingIdentityProps = Omit<AssetItemIdentityLayoutProps, 'icon' | 'name'>;

/** A stake is listed among the assets without being one, so it has no icon or name of its own. */
export const AssetItemStakingIdentity = (props: AssetItemStakingIdentityProps) => (
    <AssetItemIdentityLayout
        {...props}
        icon={
            <IconCircle icon={PiggyBankFilledIcon} size={ASSET_ITEM_ICON_SIZE} intent="neutral" />
        }
        name={<Translation id="TR_EARN_STAKING" />}
    />
);
