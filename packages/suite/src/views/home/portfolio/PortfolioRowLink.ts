import styled from 'styled-components';

import { commonFocusStyles } from '@trezor/components';

export const PortfolioRowLink = styled.button`
    width: 100%;
    cursor: pointer;
    text-align: left;

    &:focus-visible {
        ${commonFocusStyles}
    }
`;
