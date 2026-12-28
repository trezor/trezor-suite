import { useSelector } from 'react-redux';

import { NewAccountDialog } from './NewAccountDialog';
import { selectIsNewAccountDialogOpen } from '../state/northStarSlice';

/** Mounted once in the layout: Home and the global search both open the same dialog. */
export const NewAccountDialogHost = () => {
    const isOpen = useSelector(selectIsNewAccountDialogOpen);

    return isOpen ? <NewAccountDialog /> : null;
};
