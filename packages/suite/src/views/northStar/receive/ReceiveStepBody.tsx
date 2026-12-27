import { type ReactNode } from 'react';

import styled from 'styled-components';

import { useFocusOnOpen } from '../actions/useFocusOnOpen';

// Focus lands here only to start a screen reader reading; there is nothing to show for it.
const Body = styled.div`
    display: flex;
    flex-direction: column;
    gap: 12px;

    &:focus {
        outline: none;
    }
`;

type ReceiveStepBodyProps = {
    /** The id of the step's heading, which names the step for a screen reader. */
    labelledBy: string;
    children: ReactNode;
};

/** The content of one Receive step: a named group that takes the keyboard when the step opens. */
export const ReceiveStepBody = ({ labelledBy, children }: ReceiveStepBodyProps) => {
    const bodyRef = useFocusOnOpen<HTMLDivElement>();

    return (
        <Body ref={bodyRef} role="group" aria-labelledby={labelledBy} tabIndex={-1}>
            {children}
        </Body>
    );
};
