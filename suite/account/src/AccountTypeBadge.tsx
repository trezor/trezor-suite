import { Translation } from '@suite/intl';
import { type AccountType, type NetworkType } from '@suite-common/wallet-config';
import { getAccountTypeName } from '@suite-common/wallet-utils';
import { Badge, type BadgeSize } from '@trezor/components';
import type { Bip43Path } from '@trezor/crypto-utils';

import { AttentionDot } from './AttentionDot';

type AccountTypeBadgeProps = {
    accountType?: AccountType;
    path?: Bip43Path;
    networkType?: NetworkType;
    size?: BadgeSize;
    shouldDisplayNormalType?: boolean;
    hasAttentionDot?: boolean;
};

export const AccountTypeBadge = ({
    accountType,
    path,
    networkType,
    size = 'medium',
    shouldDisplayNormalType = false,
    hasAttentionDot = false,
}: AccountTypeBadgeProps) => {
    if (!accountType || !networkType) {
        return null;
    }

    if (!shouldDisplayNormalType && accountType === 'normal') {
        return null;
    }

    const accountTypeName = getAccountTypeName({ path, accountType, networkType });

    return (
        <AttentionDot isShown={hasAttentionDot}>
            <Badge size={size}>
                {accountTypeName ? <Translation id={accountTypeName} /> : null}
            </Badge>
        </AttentionDot>
    );
};
