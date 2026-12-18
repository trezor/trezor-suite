import { useState } from 'react';

import styled from 'styled-components';

import { Translation, useTranslation } from '@suite/intl';
import { Badge, Button, Card, Column, Icon, IconButton, Row, Text } from '@trezor/components';
import {
    CaretDownIcon,
    CaretRightIcon,
    EyeIcon,
    EyeSlashIcon,
    PencilSimpleIcon,
} from '@trezor/icons';
import { isNotUndefined } from '@trezor/utils';

import { type AccountFolder } from '#src/types/wallet/accountFolders';

import { FolderIcon } from '../FolderIcon';
import { ManagedAccount } from './ManagedAccount';
import { ManagedBalance } from './ManagedBalance';
import { OrganizerRow } from './OrganizerRow';
import { type AccountManager } from './useManageAccounts';

const FolderToggle = styled.button`
    flex: 1;
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
`;

type AccountGroupProps = {
    manager: AccountManager;
    folder?: AccountFolder;
    isHidden?: boolean;
    index?: number;
};

export const AccountGroup = ({ manager, folder, isHidden = false, index }: AccountGroupProps) => {
    const [isOpen, setIsOpen] = useState(!isHidden);
    const { translationString } = useTranslation();
    const keys = isHidden
        ? manager.hiddenAccountKeys
        : (folder?.accountKeys ?? manager.looseAccountKeys);
    const accounts = keys.map(key => manager.byKey.get(key)).filter(isNotUndefined);
    const showHeader =
        isHidden || manager.folders.length > 0 || manager.hiddenAccountKeys.length > 0;
    const emptyMessage = showHeader ? 'TR_FOLDER_DROP' : 'TR_ACCOUNT_NO_ACCOUNTS';
    const headerId = folder ? '@manage-accounts/folder' : '@manage-accounts/loose';

    return (
        <Card paddingType="none">
            <Column hasDivider={!folder && !isHidden}>
                {showHeader && (
                    <OrganizerRow
                        manager={manager}
                        folder={folder}
                        isHidden={isHidden}
                        item={folder ? { kind: 'folder', id: folder.id } : undefined}
                        index={index}
                        size={manager.folders.length}
                        testId={isHidden ? '@manage-accounts/hidden-group' : headerId}
                    >
                        {folder || isHidden ? (
                            <>
                                <FolderToggle
                                    type="button"
                                    aria-expanded={isOpen}
                                    data-testid={isHidden ? '@manage-accounts/hidden' : undefined}
                                    onClick={() => setIsOpen(!isOpen)}
                                >
                                    <Row gap={8}>
                                        <Icon
                                            as={isOpen ? CaretDownIcon : CaretRightIcon}
                                            size={16}
                                        />
                                        {folder ? (
                                            <FolderIcon folder={folder} size={24} />
                                        ) : (
                                            <Icon as={EyeSlashIcon} size={24} intent="neutral" />
                                        )}
                                        <Text
                                            typographyStyle="body-md-strong"
                                            ellipsisLineCount={1}
                                        >
                                            {folder ? folder.name : <Translation id="TR_HIDDEN" />}
                                        </Text>
                                        <Badge size="small">{keys.length}</Badge>
                                    </Row>
                                </FolderToggle>
                                {folder && (
                                    <>
                                        <ManagedBalance accountKeys={keys} />
                                        <IconButton
                                            icon={PencilSimpleIcon}
                                            intent="neutral"
                                            priority="secondary"
                                            size="small"
                                            aria-label={translationString('TR_EDIT_FOLDER')}
                                            tooltip={{
                                                content: <Translation id="TR_EDIT_FOLDER" />,
                                            }}
                                            onClick={() =>
                                                manager.setDialog({ action: 'edit', folder })
                                            }
                                            data-testid="@manage-accounts/edit"
                                        />
                                    </>
                                )}
                            </>
                        ) : (
                            <>
                                <Text priority="secondary">
                                    <Translation id="TR_NO_FOLDER" />
                                </Text>
                                <Badge size="small">{keys.length}</Badge>
                            </>
                        )}
                    </OrganizerRow>
                )}
                {isOpen && accounts.length === 0 && (
                    <OrganizerRow
                        manager={manager}
                        folder={folder}
                        isHidden={isHidden}
                        testId="@manage-accounts/empty"
                    >
                        <Text align="center" width="100%" priority="secondary">
                            <Translation id={isHidden ? 'TR_HIDE_ACCOUNT_DROP' : emptyMessage} />
                        </Text>
                    </OrganizerRow>
                )}
                {isOpen &&
                    accounts.map((account, position) => (
                        <OrganizerRow
                            key={account.key}
                            manager={manager}
                            folder={folder}
                            isHidden={isHidden}
                            item={{ kind: 'account', key: account.key }}
                            index={position}
                            size={accounts.length}
                            testId={`@manage-accounts/account/${account.symbol}/${account.accountType}/${account.index}`}
                        >
                            <ManagedAccount account={account} />
                            {isHidden ? (
                                <Button
                                    iconLeft={EyeIcon}
                                    intent="neutral"
                                    priority="secondary"
                                    size="small"
                                    onClick={() =>
                                        manager.move({ kind: 'account', key: account.key }, {})
                                    }
                                    data-testid="@manage-accounts/restore"
                                >
                                    <Translation id="TR_RESTORE_ACCOUNT" />
                                </Button>
                            ) : (
                                <IconButton
                                    icon={EyeSlashIcon}
                                    intent="neutral"
                                    priority="secondary"
                                    size="small"
                                    aria-label={translationString('TR_HIDE_ACCOUNT')}
                                    tooltip={{ content: <Translation id="TR_HIDE_ACCOUNT" /> }}
                                    onClick={() =>
                                        manager.move(
                                            { kind: 'account', key: account.key },
                                            { isHidden: true },
                                        )
                                    }
                                    data-testid="@manage-accounts/hide"
                                />
                            )}
                        </OrganizerRow>
                    ))}
            </Column>
        </Card>
    );
};
