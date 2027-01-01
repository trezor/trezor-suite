import styled from 'styled-components';

/** Hints render `null` when they do not apply, so an empty list takes no space or gap. */
export const AddressHints = styled.div`
    display: flex;
    flex-direction: column;
    gap: 4px;

    &:empty {
        display: none;
    }
`;
