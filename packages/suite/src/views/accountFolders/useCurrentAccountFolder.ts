import { selectRouterParams } from '@suite/router';

import { useSelector } from '#src/hooks/suite/useSelector';
import { selectAccountFolders } from '#src/reducers/wallet/accountFolders';

export const useCurrentAccountFolder = () => {
    const params = useSelector(selectRouterParams);
    const folders = useSelector(selectAccountFolders);

    return params && 'folderId' in params
        ? folders.find(folder => folder.id === params.folderId)
        : undefined;
};
