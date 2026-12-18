import { useEffect } from 'react';

import styled from 'styled-components';

import {
    type ButtonVariant,
    SelectBar,
    setButtonVariant,
    toggleButtonVariant,
    useButtonVariant,
} from '@trezor/components';
import { zIndices } from '@trezor/theme';

// PROTOTYPE: floats over every screen (modals and onboarding included) so testers can flip the
// button design anywhere in the app. Alt+Shift+B toggles it from the keyboard.

const Container = styled.div`
    position: fixed;
    top: 8px;
    left: 50%;
    transform: translateX(-50%);
    z-index: ${zIndices.toast};
    padding: 4px;
    border-radius: 16px;
    background: ${({ theme }) => theme.surfaceFillFixed};
    box-shadow: ${({ theme }) => theme.surfaceShadowFixed};
    -webkit-app-region: no-drag;
`;

const options: { label: string; value: ButtonVariant }[] = [
    { label: 'Current buttons', value: 'current' },
    { label: 'New buttons', value: 'new' },
];

export const ButtonVariantSwitch = () => {
    const variant = useButtonVariant();

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.altKey && event.shiftKey && event.code === 'KeyB') {
                event.preventDefault();
                toggleButtonVariant();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    return (
        <Container data-testid="@prototype/button-variant-switch">
            <SelectBar
                size="small"
                options={options}
                selectedOption={variant}
                onChange={setButtonVariant}
            />
        </Container>
    );
};
