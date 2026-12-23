import { Translation } from '@suite/intl';
import { Badge, H2, Row } from '@trezor/components';

import { FolderIcon } from '#src/views/accountFolders/FolderIcon';
import { useCurrentAccountFolder } from '#src/views/accountFolders/useCurrentAccountFolder';

export const AccountFolderName = () => {
    const folder = useCurrentAccountFolder();

    if (!folder) return null;

    return (
        <Row gap={12} minWidth={0}>
            <FolderIcon folder={folder} size={28} />
            <H2 typographyStyle="headline-md" ellipsisLineCount={1}>
                {folder.name}
            </H2>
            <Badge intent="neutral" size="small">
                <Translation id="TR_ACCOUNT_COUNT" values={{ count: folder.accountKeys.length }} />
            </Badge>
        </Row>
    );
};
