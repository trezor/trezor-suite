import { type MouseEvent, useState } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import { type DropdownMenuItemProps, IconButton, Menu, Popover } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import {
    ArrowDownIcon,
    ArrowUpIcon,
    ArrowsLeftRightIcon,
    DotsThreeIcon,
    InfoIcon,
} from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useRequestFlow } from '../actions/useRequestFlow';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';
import { useSidePanel } from '../sidePanel/useSidePanel';
import { northStarActions } from '../state/northStarSlice';

const MENU_MIN_WIDTH = 200;

type MultichainAccountRowMenuProps = {
    multichainAccountId: MultichainAccountId;
    accountName: string;
    /** The account's number, as its row is known to tests. */
    accountNumber: number;
    /** A move needs something to move and another account to move it to. */
    canMove: boolean;
};

/**
 * What can be done with an account straight from its row on Home. A button of its own next to
 * the row's toggle, so opening the menu never opens or closes the account.
 */
export const MultichainAccountRowMenu = ({
    multichainAccountId,
    accountName,
    accountNumber,
    canMove,
}: MultichainAccountRowMenuProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const { dispatch } = useServices(injectDispatch);
    const { translationString } = useTranslation();
    const { openSidePanel } = useSidePanel();
    const requestFlow = useRequestFlow();

    // The menu takes Enter and Space for its items while it is open. Letting go of the button
    // keeps the same key press from also reaching it and opening the menu again.
    const leaveMenuButton = () => {
        const menuButton = document.activeElement;

        if (menuButton instanceof HTMLElement) {
            menuButton.blur();
        }

        return menuButton;
    };

    const toggleMenu = (event: MouseEvent<HTMLButtonElement>) => {
        const isFromKeyboard = event.detail === 0;

        // While the menu is open the keyboard belongs to its items.
        if (isFromKeyboard && isOpen) {
            return;
        }

        setIsOpen(!isOpen);
    };

    const testId = `@north-star/account/${accountNumber}/menu`;
    const items: DropdownMenuItemProps[] = [
        {
            label: <Translation id="TR_NS_RECEIVE" />,
            icon: ArrowDownIcon,
            onClick: () => {
                leaveMenuButton();
                requestFlow({ kind: 'receive', multichainAccountId });
            },
            'data-testid': `${testId}/receive`,
        },
        {
            label: <Translation id="TR_NS_SEND" />,
            icon: ArrowUpIcon,
            onClick: () => {
                leaveMenuButton();
                requestFlow({ kind: 'send', multichainAccountId });
            },
            'data-testid': `${testId}/send`,
        },
        {
            label: <Translation id="TR_NS_MOVE" />,
            icon: ArrowsLeftRightIcon,
            isHidden: !canMove,
            onClick: () => {
                leaveMenuButton();
                dispatch(northStarActions.requestMove({ fromAccountId: multichainAccountId }));
            },
            'data-testid': `${testId}/move`,
        },
        {
            label: <Translation id="TR_NS_ACCOUNT_DETAILS" />,
            icon: InfoIcon,
            hasSeparatorBefore: true,
            // Closing the panel hands the keyboard back to the menu's button.
            onClick: () =>
                openSidePanel({ kind: 'account-details', multichainAccountId }, leaveMenuButton()),
            'data-testid': `${testId}/details`,
        },
    ];

    return (
        <Popover
            isOpen={isOpen}
            onOpenChange={setIsOpen}
            placement={{ position: 'bottom', alignment: 'end' }}
            content={
                <Menu items={items} minWidth={MENU_MIN_WIDTH} onClose={() => setIsOpen(false)} />
            }
        >
            <IconButton
                icon={DotsThreeIcon}
                size="small"
                intent="neutral"
                priority="secondary"
                aria-label={translationString('TR_NS_ACCOUNT_ACTIONS', { name: accountName })}
                tooltip={{ isActive: false }}
                onClick={toggleMenu}
                data-testid={testId}
            />
        </Popover>
    );
};
