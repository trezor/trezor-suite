import { useSelector } from 'react-redux';

import { GuideButton, selectIsSidePanelOpen } from '@trezor/suite';

/**
 * The Guide button floats over the bottom right corner, which is where the North Star side panel
 * is, so it steps aside while the panel is open.
 */
export const NorthStarGuideButton = () => {
    const isSidePanelOpen = useSelector(selectIsSidePanelOpen);

    return isSidePanelOpen ? null : <GuideButton />;
};
