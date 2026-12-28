import { useState } from 'react';

import { Translation } from '@suite/intl';
import { Column, Row, Text, TextButton } from '@trezor/components';

import { AccountEditForm } from './AccountEditForm';
import { MultichainAccountTile } from '../common/MultichainAccountTile';
import {
    type MultichainAccountIcon,
    type MultichainAccountId,
} from '../multichainAccounts/multichainAccountTypes';

type AccountDetailsHeaderProps = {
    multichainAccountId: MultichainAccountId;
    name: string;
    icon: MultichainAccountIcon;
    colour: string;
    number: number;
    networkCount: number;
};

export const AccountDetailsHeader = ({
    multichainAccountId,
    name,
    icon,
    colour,
    number,
    networkCount,
}: AccountDetailsHeaderProps) => {
    const [isEditing, setIsEditing] = useState(false);

    if (isEditing) {
        return (
            <AccountEditForm
                multichainAccountId={multichainAccountId}
                name={name}
                icon={icon}
                colour={colour}
                onDone={() => setIsEditing(false)}
            />
        );
    }

    return (
        <Row gap={12} justifyContent="space-between">
            <Row gap={12} minWidth={0}>
                <MultichainAccountTile icon={icon} colour={colour} size={48} />
                <Column alignItems="flex-start" minWidth={0}>
                    <Text typographyStyle="body-md-strong" ellipsisLineCount={1}>
                        {name}
                    </Text>
                    <Text typographyStyle="body-sm" color="contentSecondary">
                        <Translation
                            id="TR_NS_ACCOUNT_SUMMARY"
                            values={{ number, count: networkCount }}
                        />
                    </Text>
                </Column>
            </Row>
            <TextButton
                onClick={() => setIsEditing(true)}
                data-testid="@north-star/account-details/edit"
            >
                <Translation id="TR_NS_EDIT" />
            </TextButton>
        </Row>
    );
};
