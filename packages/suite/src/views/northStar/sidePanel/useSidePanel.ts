import { useSelector } from 'react-redux';

import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { close as closeGuide } from '#src/actions/suite/guideActions';

import { rememberSidePanelOpener, restoreFocusToSidePanelOpener } from './sidePanelOpener';
import { type SidePanelContent, northStarActions, selectSidePanel } from '../state/northStarSlice';

/** Opens and closes the side panel. One thing at a time: opening replaces what is shown. */
export const useSidePanel = () => {
    const sidePanel = useSelector(selectSidePanel);
    const { dispatch } = useServices(injectDispatch);

    const openSidePanel = (content: SidePanelContent, openerElement?: Element | null) => {
        rememberSidePanelOpener(openerElement ?? document.activeElement);
        // The Guide lives on the same side, so the two take turns.
        dispatch(closeGuide());
        dispatch(northStarActions.openSidePanel(content));
    };

    const closeSidePanel = () => {
        dispatch(northStarActions.closeSidePanel());
        restoreFocusToSidePanelOpener();
    };

    return { sidePanel, openSidePanel, closeSidePanel };
};
