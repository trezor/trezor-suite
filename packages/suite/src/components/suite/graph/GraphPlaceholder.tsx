import styled from 'styled-components';

import { HiddenPlaceholder } from '@suite/discreet-mode';

export const GraphPlaceholder = styled(HiddenPlaceholder).attrs({
    hideContent: true,
})`
    display: flex;
    flex: 1 1 auto;
    height: 320px;
    align-items: center;
    justify-content: center;
`;
