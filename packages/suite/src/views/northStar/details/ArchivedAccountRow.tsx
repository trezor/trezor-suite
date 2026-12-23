import { Translation } from '@suite/intl';
import { Button, Row, Text } from '@trezor/components';

import { useDetailsToast } from './useDetailsToast';
import { useUpdateMultichainAccount } from './useUpdateMultichainAccount';
import { MultichainAccountTile } from '../common/MultichainAccountTile';
import {
    type MultichainAccountIcon,
    type MultichainAccountId,
} from '../multichainAccounts/multichainAccountTypes';

type ArchivedAccountRowProps = {
    multichainAccountId: MultichainAccountId;
    name: string;
    icon: MultichainAccountIcon;
    colour: string;
    number: number;
};

export const ArchivedAccountRow = ({
    multichainAccountId,
    name,
    icon,
    colour,
    number,
}: ArchivedAccountRowProps) => {
    const updateMultichainAccount = useUpdateMultichainAccount(multichainAccountId);
    const showToast = useDetailsToast();

    const recover = () => {
        updateMultichainAccount({ isArchived: false });
        showToast('TR_NS_ACCOUNT_RECOVERED');
    };

    return (
        <Row gap={12} justifyContent="space-between">
            <Row gap={12} minWidth={0}>
                <MultichainAccountTile icon={icon} colour={colour} size={32} />
                <Text typographyStyle="body-md" ellipsisLineCount={1}>
                    {name}
                </Text>
            </Row>
            <Button
                size="small"
                intent="neutral"
                priority="secondary"
                onClick={recover}
                data-testid={`@north-star/settings/archived-accounts/${number}/recover`}
            >
                <Translation id="TR_NS_RECOVER" />
            </Button>
        </Row>
    );
};
