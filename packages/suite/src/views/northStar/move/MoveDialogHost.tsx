import { useSelector } from 'react-redux';

import { MoveDialog } from './MoveDialog';
import { selectMoveRequest } from '../state/northStarSlice';

/** Mounted once in the layout, so every Move button and the global search share one dialog. */
export const MoveDialogHost = () => {
    const request = useSelector(selectMoveRequest);

    return request === null ? null : <MoveDialog request={request} />;
};
