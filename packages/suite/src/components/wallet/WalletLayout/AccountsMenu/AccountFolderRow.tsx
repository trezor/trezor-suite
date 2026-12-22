import styled from 'styled-components';

import { useTranslation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { Icon, Row, Text, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretDownIcon, CaretRightIcon, EyeSlashIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useResponsiveContext } from '#src/support/suite/ResponsiveContext';
import { type AccountFolder } from '#src/types/wallet/accountFolders';
import { FolderIcon } from '#src/views/accountFolders/FolderIcon';

const FolderButton = styled.button`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    flex: 1;
    min-width: 0;
    border: 0;
    border-radius: 10px;
    padding: 10px 8px;
    background: none;
    cursor: pointer;

    &:hover {
        background: ${({ theme }) => theme.elementFillGhostHovered};
    }

    &[aria-current='page'] {
        background: ${({ theme }) => theme.elementFillElevated};
    }
`;

const ToggleButton = styled(FolderButton)`
    flex: none;
`;

type AccountFolderRowProps = {
    isExpanded: boolean;
    onToggle: () => void;
} & ({ folder: AccountFolder; isSelected: boolean } | { hiddenCount: number });

export const AccountFolderRow = (props: AccountFolderRowProps) => {
    const { isExpanded, onToggle } = props;
    const { dispatch } = useServices(injectDispatch);
    const { isSidebarCollapsed } = useResponsiveContext();
    const { translationString } = useTranslation();

    if ('hiddenCount' in props) {
        return (
            <Row>
                <FolderButton
                    type="button"
                    data-testid="@account-menu/toggle-hidden"
                    aria-expanded={isExpanded}
                    onClick={onToggle}
                >
                    <Icon as={EyeSlashIcon} size={20} priority="secondary" />
                    <Text
                        typographyStyle="body-md-strong"
                        priority="secondary"
                        margin={{ right: 'auto' }}
                        ellipsisLineCount={1}
                    >
                        {translationString('TR_ACCOUNT_FOLDERS_HIDDEN_ACCOUNTS')}
                    </Text>
                    <Text typographyStyle="body-sm" priority="secondary" margin={{ right: 10 }}>
                        {props.hiddenCount}
                    </Text>
                    <Icon as={isExpanded ? CaretDownIcon : CaretRightIcon} size={16} />
                </FolderButton>
            </Row>
        );
    }

    const { folder, isSelected } = props;
    const canToggle = isSelected && !isSidebarCollapsed;
    const openFolder = () =>
        dispatch(
            gotoThunk({
                routeName: 'suite-account-folder',
                params: { folderId: folder.id },
            }),
        );

    return (
        <Row gap={4} alignItems="center">
            <Tooltip
                content={folder.name}
                isActive={isSidebarCollapsed}
                placement="right"
                flex="1"
                minWidth={0}
            >
                <FolderButton
                    data-testid="@account-menu/folder"
                    aria-label={folder.name}
                    aria-current={isSelected ? 'page' : undefined}
                    aria-expanded={canToggle ? isExpanded : undefined}
                    onClick={canToggle ? onToggle : openFolder}
                >
                    <FolderIcon folder={folder} size={isSidebarCollapsed ? 22 : 20} />
                    {!isSidebarCollapsed && (
                        <>
                            <Text
                                typographyStyle="body-md-strong"
                                intent={isSelected ? 'brand' : 'neutral'}
                                ellipsisLineCount={1}
                                margin={{ right: 'auto' }}
                            >
                                {folder.name}
                            </Text>
                            <Text typographyStyle="body-sm" priority="secondary">
                                {folder.accountKeys.length}
                            </Text>
                        </>
                    )}
                </FolderButton>
            </Tooltip>
            {!isSidebarCollapsed && (
                <ToggleButton
                    aria-label={
                        translationString(isExpanded ? 'TR_COLLAPSE' : 'TR_EXPAND') +
                        ' ' +
                        folder.name
                    }
                    aria-expanded={isExpanded}
                    data-testid="@account-menu/toggle-folder"
                    onClick={onToggle}
                >
                    <Icon as={isExpanded ? CaretDownIcon : CaretRightIcon} size={16} />
                </ToggleButton>
            )}
        </Row>
    );
};
