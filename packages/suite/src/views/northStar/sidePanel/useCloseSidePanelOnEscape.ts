import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { selectHasActiveModal } from '@suite/modal';

const isTextField = (element: Element | null) =>
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    (element instanceof HTMLElement && element.isContentEditable);

// Menus and dropdowns take Esc for themselves while they are open.
const isMenuOpen = () => document.querySelector('[role="menu"], [role="listbox"]') !== null;

type UseCloseSidePanelOnEscapeParams = {
    isOpen: boolean;
    onClose: () => void;
};

export const useCloseSidePanelOnEscape = ({ isOpen, onClose }: UseCloseSidePanelOnEscapeParams) => {
    const hasActiveModal = useSelector(selectHasActiveModal);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || event.defaultPrevented) {
                return;
            }

            if (hasActiveModal || isTextField(document.activeElement) || isMenuOpen()) {
                return;
            }

            onClose();
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [hasActiveModal, isOpen, onClose]);
};
