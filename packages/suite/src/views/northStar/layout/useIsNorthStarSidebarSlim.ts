import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { SIDEBAR_AUTO_SLIM_WINDOW_WIDTH } from './northStarLayoutConstants';
import { selectIsSidebarSlimByUser } from '../state/northStarSlice';

const getIsWindowNarrow = () => window.innerWidth < SIDEBAR_AUTO_SLIM_WINDOW_WIDTH;

/**
 * Slim when the user chose it, or while the window is too narrow for the full sidebar. A sidebar
 * the window made slim opens again once there is room; one the user made slim stays slim.
 */
export const useIsNorthStarSidebarSlim = () => {
    const isSlimByUser = useSelector(selectIsSidebarSlimByUser);
    const [isWindowNarrow, setIsWindowNarrow] = useState(getIsWindowNarrow);

    useEffect(() => {
        const handleResize = () => setIsWindowNarrow(getIsWindowNarrow());

        window.addEventListener('resize', handleResize);

        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return isSlimByUser || isWindowNarrow;
};
