import { Translation } from '@suite/intl';
import { Button, Column, Row, Text } from '@trezor/components';
import { FolderPlusIcon } from '@trezor/icons';

import { AccountGroup } from './AccountGroup';
import { AddAccountButton } from './AddAccountButton';
import { FolderDialog } from './FolderDialog';
import { HideAccountDialog } from './HideAccountDialog';
import { useManageAccounts } from './useManageAccounts';

export const ManageAccounts = () => {
    const manager = useManageAccounts();
    const { folders, looseAccountKeys, hiddenAccountKeys, dialog, setDialog } = manager;

    const count = folders.reduce(
        (total, folder) => total + folder.accountKeys.length,
        looseAccountKeys.length + hiddenAccountKeys.length,
    );

    return (
        <Column gap={16} data-testid="@manage-accounts">
            <Row gap={12} flexWrap="wrap">
                <Text priority="secondary" margin={{ right: 'auto' }}>
                    <Translation id="TR_ACCOUNT_COUNT" values={{ count }} />
                </Text>
                <Button
                    iconLeft={FolderPlusIcon}
                    intent="neutral"
                    priority="secondary"
                    onClick={() => setDialog({ action: 'edit' })}
                    data-testid="@manage-accounts/new-folder"
                >
                    <Translation id="TR_NEW_FOLDER" />
                </Button>
                <AddAccountButton />
            </Row>
            {folders.map((folder, index) => (
                <AccountGroup key={folder.id} folder={folder} index={index} manager={manager} />
            ))}
            <AccountGroup manager={manager} />
            <AccountGroup manager={manager} isHidden />
            {dialog?.action === 'hide' ? (
                <HideAccountDialog manager={manager} dialog={dialog} />
            ) : (
                dialog && <FolderDialog manager={manager} dialog={dialog} />
            )}
        </Column>
    );
};
