import { Row, Text } from '@trezor/components';

import { MultichainAccountTile } from '../common/MultichainAccountTile';
import { type MultichainAccount } from '../multichainAccounts/multichainAccountTypes';

type MultichainAccountBadgeProps = {
    account: Pick<MultichainAccount, 'name' | 'icon' | 'colour'>;
};

const TILE_SIZE = 16;

/** Names the multi-chain account a transaction row belongs to. */
export const MultichainAccountBadge = ({ account }: MultichainAccountBadgeProps) => (
    <Row gap={4} minWidth={0} data-testid="@north-star/transaction-item/account">
        <MultichainAccountTile icon={account.icon} colour={account.colour} size={TILE_SIZE} />
        <Text typographyStyle="body-xs" color="contentSecondary" ellipsisLineCount={1}>
            {account.name}
        </Text>
    </Row>
);
