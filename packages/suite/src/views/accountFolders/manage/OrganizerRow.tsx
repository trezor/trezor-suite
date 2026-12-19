import { type DragEvent, type ReactNode, useState } from 'react';

import styled from 'styled-components';

import { Translation, useTranslation } from '@suite/intl';
import {
    Box,
    type DropdownMenuItemProps,
    Icon,
    IconButton,
    Menu,
    Popover,
    Row,
} from '@trezor/components';
import {
    ArrowDownIcon,
    ArrowUpIcon,
    DotsSixVerticalIcon,
    DotsThreeIcon,
    FolderMinusIcon,
    FolderOpenIcon,
    FolderPlusIcon,
    TrashIcon,
} from '@trezor/icons';

import { type AccountFolder } from '#src/types/wallet/accountFolders';

import { type AccountManager, type ManagedItem } from './useManageAccounts';

const Line = styled.div`
    &[data-drop='before'] {
        box-shadow: inset 0 2px ${({ theme }) => theme.contentBrand};
    }

    &[data-drop='after'] {
        box-shadow: inset 0 -2px ${({ theme }) => theme.contentBrand};
    }

    &:first-child:has(~ [data-drop='before'], ~ [data-drop='after']) {
        [data-sort-label='network'] {
            display: none;
        }

        [data-sort-label='custom'] {
            display: inline;
            color: ${({ theme }) => theme.contentBrand};
        }
    }

    &[data-nested='true'] {
        position: relative;
        padding-left: 32px;

        &::before,
        &::after {
            content: '';
            position: absolute;
            left: 25px;
            background: ${({ theme }) => theme.surfaceBorderSunken};
            pointer-events: none;
        }

        &::before {
            top: 0;
            bottom: 0;
            width: 1px;
        }

        &:last-child::before {
            bottom: 50%;
        }

        &::after {
            top: 50%;
            height: 1px;
            width: 15px;
        }
    }
`;

type DropPosition = 'before' | 'after' | 'inside';

type OrganizerRowProps = {
    manager: AccountManager;
    folder?: AccountFolder;
    isHidden?: boolean;
    item?: ManagedItem;
    index?: number;
    size?: number;
    children: ReactNode;
    testId: string;
};

export const OrganizerRow = ({
    manager,
    folder,
    isHidden,
    item,
    index = 0,
    size = 0,
    children,
    testId,
}: OrganizerRowProps) => {
    const { folders, dragged, setDragged, move, setDialog } = manager;
    const { translationString } = useTranslation();
    const [dropPosition, setDropPosition] = useState<DropPosition>();
    const [isOpen, setIsOpen] = useState(false);
    const folderId = folder?.id;
    const keys = isHidden
        ? manager.hiddenAccountKeys
        : (folder?.accountKeys ?? manager.looseAccountKeys);
    const canDrop =
        dragged?.kind === 'folder'
            ? item?.kind === 'folder' && item.id !== dragged.id
            : dragged?.kind === 'account' &&
              (item?.kind === 'account' ? item.key !== dragged.key : !keys.includes(dragged.key));

    const getDropPosition = (event: DragEvent<HTMLDivElement>): DropPosition | undefined => {
        if (dragged?.kind !== item?.kind) return 'inside';

        const { top, height } = event.currentTarget.getBoundingClientRect();

        const before = event.clientY < Math.floor(top + height / 2);
        if (dragged?.kind === 'account' && keys[before ? index - 1 : index + 1] === dragged.key) {
            return undefined;
        }

        return before ? 'before' : 'after';
    };

    const getDropIndex = (source: ManagedItem, position: DropPosition) => {
        if (position === 'inside') return undefined;

        const sourceIndex =
            source.kind === 'folder'
                ? folders.findIndex(entry => entry.id === source.id)
                : keys.indexOf(source.key);
        const target = position === 'after' ? index + 1 : index;

        // move() removes the source before inserting it at the destination.
        return sourceIndex >= 0 && sourceIndex < target ? target - 1 : target;
    };

    const getActions = (entry: ManagedItem) => {
        const actions: DropdownMenuItemProps[] = [
            {
                icon: ArrowUpIcon,
                label: translationString('TR_MOVE_UP'),
                isDisabled: index === 0,
                onClick: () => move(entry, { folderId, isHidden, index: index - 1 }),
            },
            {
                icon: ArrowDownIcon,
                label: translationString('TR_MOVE_DOWN'),
                isDisabled: index === size - 1,
                onClick: () => move(entry, { folderId, isHidden, index: index + 1 }),
            },
        ];

        if (entry.kind === 'account') {
            for (const target of folders) {
                if (target.id === folderId) continue;

                actions.push({
                    icon: FolderOpenIcon,
                    label: translationString('TR_MOVE_TO_FOLDER', { name: target.name }),
                    onClick: () => move(entry, { folderId: target.id }),
                });
            }

            if (folder) {
                actions.push({
                    icon: FolderMinusIcon,
                    label: translationString('TR_NO_FOLDER'),
                    onClick: () => move(entry, {}),
                });
            }

            if (!isHidden) {
                actions.push({
                    icon: FolderPlusIcon,
                    label: translationString('TR_NEW_FOLDER'),
                    onClick: () => setDialog({ action: 'edit', accountKey: entry.key }),
                });
            }
        } else if (folder) {
            actions.push({
                icon: TrashIcon,
                label: translationString('TR_REMOVE_FOLDER'),
                onClick: () => setDialog({ action: 'remove', folder }),
            });
        }

        return actions;
    };

    return (
        <Line
            data-nested={item?.kind === 'account' && Boolean(folder || isHidden)}
            data-testid={testId}
            data-drop={canDrop ? dropPosition : undefined}
            draggable={!!item}
            onDragStart={event => {
                if (!item) return;
                event.dataTransfer.clearData();
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', '');
                setDragged(item);
            }}
            onDragEnd={() => setDragged(undefined)}
            onDragOver={event => {
                if (!canDrop) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                setDropPosition(getDropPosition(event));
            }}
            onDragLeave={event => {
                if (!(
                    event.relatedTarget instanceof Node &&
                    event.currentTarget.contains(event.relatedTarget)
                )) {
                    setDropPosition(undefined);
                }
            }}
            onDrop={event => {
                if (!dragged || !canDrop) return;
                event.preventDefault();
                const position = getDropPosition(event);
                if (position) {
                    move(dragged, { folderId, isHidden, index: getDropIndex(dragged, position) });
                }
                setDragged(undefined);
                setDropPosition(undefined);
            }}
        >
            <Box
                backgroundColor={
                    canDrop && dropPosition === 'inside' ? 'elementFillGhostHovered' : undefined
                }
            >
                <Row gap={12} padding={{ horizontal: 16, vertical: 8 }} minHeight={56}>
                    {item && (
                        <span style={{ cursor: 'grab' }}>
                            <Icon
                                as={DotsSixVerticalIcon}
                                intent="neutral"
                                priority="secondary"
                                size={18}
                            />
                        </span>
                    )}
                    {children}
                    {item && (
                        <Popover
                            isOpen={isOpen}
                            onOpenChange={setIsOpen}
                            placement={{ position: 'bottom', alignment: 'end' }}
                            content={
                                isOpen && (
                                    <Menu
                                        maxHeight={320}
                                        onClose={() => setIsOpen(false)}
                                        items={getActions(item)}
                                    />
                                )
                            }
                        >
                            <IconButton
                                icon={DotsThreeIcon}
                                size="small"
                                intent="neutral"
                                priority="secondary"
                                onClick={() => setIsOpen(!isOpen)}
                                aria-label={translationString('TR_FOLDER_OPTIONS')}
                                tooltip={{ content: <Translation id="TR_FOLDER_OPTIONS" /> }}
                                data-testid="@manage-accounts/more"
                            />
                        </Popover>
                    )}
                </Row>
            </Box>
        </Line>
    );
};
