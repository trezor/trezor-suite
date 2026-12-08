import { type MouseEvent, type ReactNode, useState } from 'react';

import styled from 'styled-components';

import {
    type HiddenAccountsRootState,
    selectCanChangeAccountVisibility,
    useAccountVisibility,
} from '@suite/account';
import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Menu, Popover } from '@trezor/components';
import { EyeIcon, EyeSlashIcon } from '@trezor/icons';

import { useSelector } from '#src/hooks/suite/useSelector';

const POPOVER_COMPONENT_NAME = 'AccountContextMenu';

// The popover wraps the row in its own trigger element, which has to stretch like the row does.
const ContextMenuArea = styled.div`
    display: flex;
    flex: 1;
    min-width: 0;

    & > [data-component='${POPOVER_COMPONENT_NAME}'] {
        flex: 1;
        min-width: 0;
    }
`;

type AccountContextMenuProps = {
    account: Account;
    dataTestKey: string;
    children: ReactNode;
};

const AccountVisibilityContextMenu = ({
    account,
    dataTestKey,
    children,
}: AccountContextMenuProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const { isHidden, toggleAccountVisibility, confirmationModal } = useAccountVisibility(account);

    const handleContextMenu = (event: MouseEvent) => {
        event.preventDefault();
        setIsOpen(true);
    };

    return (
        <>
            {/* Kept outside the area, as a right click inside the modal would bubble up to it. */}
            {confirmationModal}
            <ContextMenuArea onContextMenu={handleContextMenu}>
                <Popover
                    data-component={POPOVER_COMPONENT_NAME}
                    isOpen={isOpen}
                    onOpenChange={setIsOpen}
                    placement={{ position: 'bottom', alignment: 'end' }}
                    content={
                        <Menu
                            onClose={() => setIsOpen(false)}
                            items={[
                                {
                                    label: (
                                        <Translation
                                            id={isHidden ? 'TR_UNHIDE_ACCOUNT' : 'TR_HIDE_ACCOUNT'}
                                        />
                                    ),
                                    icon: isHidden ? EyeIcon : EyeSlashIcon,
                                    onClick: toggleAccountVisibility,
                                    'data-testid': `${dataTestKey}/context-menu/visibility`,
                                },
                            ]}
                        />
                    }
                >
                    {children}
                </Popover>
            </ContextMenuArea>
        </>
    );
};

/** Opens the account's actions on a right click. Without any action, the row is left as it is. */
export const AccountContextMenu = (props: AccountContextMenuProps) => {
    const canChangeVisibility = useSelector((state: HiddenAccountsRootState) =>
        selectCanChangeAccountVisibility(state, props.account.deviceState),
    );

    // Rows skip the Suite Sync services entirely while the account cannot be hidden.
    if (!canChangeVisibility) return props.children;

    return <AccountVisibilityContextMenu {...props} />;
};
