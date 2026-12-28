import { type MouseEventHandler, type ReactNode } from 'react';

import styled from 'styled-components';

import { Icon, type IconComponent, Tooltip } from '@trezor/components';

const RoundButton = styled.button`
    display: flex;
    flex: 0 0 36px;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    cursor: pointer;
    transition: background 0.15s;

    &:focus-visible {
        outline: 2px solid ${({ theme }) => theme.elementBorderFocusRing};
        outline-offset: 2px;
    }

    &:disabled,
    &[aria-disabled='true'] {
        cursor: default;
        opacity: 0.4;
    }

    &:hover:not(:disabled, [aria-disabled='true']) {
        background: ${({ theme }) => theme.elementFillNeutralSoft};
    }
`;

type TopBarButtonProps = {
    label: string;
    icon: IconComponent;
    onClick: MouseEventHandler<HTMLButtonElement>;
    isDisabled?: boolean;
    /**
     * Why the button cannot be used right now. The button then stays reachable, so the reason
     * can be read on hover and with the keyboard, but it does nothing.
     */
    disabledReason?: string;
    tooltip?: ReactNode;
    isSpinning?: boolean;
    'data-testid'?: string;
};

const Spinning = styled.span<{ $isSpinning: boolean }>`
    display: flex;

    @media (prefers-reduced-motion: no-preference) {
        animation: ${({ $isSpinning }) =>
            $isSpinning ? 'north-star-turn 900ms linear infinite' : 'none'};
    }

    @keyframes north-star-turn {
        to {
            transform: rotate(360deg);
        }
    }
`;

/** A 36px round button whose label is both its tooltip and its accessible name. */
export const TopBarButton = ({
    label,
    icon,
    onClick,
    isDisabled = false,
    disabledReason,
    tooltip,
    isSpinning = false,
    'data-testid': dataTest,
}: TopBarButtonProps) => (
    <Tooltip content={disabledReason ?? tooltip ?? label} placement="bottom">
        <RoundButton
            type="button"
            aria-label={disabledReason === undefined ? label : `${label}. ${disabledReason}`}
            aria-disabled={disabledReason === undefined ? undefined : true}
            disabled={isDisabled && disabledReason === undefined}
            onClick={disabledReason === undefined ? onClick : undefined}
            data-testid={dataTest}
        >
            <Spinning $isSpinning={isSpinning}>
                <Icon as={icon} size={20} intent="neutral" priority="secondary" />
            </Spinning>
        </RoundButton>
    </Tooltip>
);
