import { Icon } from '@trezor/components';
import { FolderOpenIcon } from '@trezor/icons';
import { isArrayMember } from '@trezor/utils';

import { type AccountFolder, folderColors } from '#src/types/wallet/accountFolders';

const colors = {
    green: 'contentBrand',
    purple: 'contentAccentViolet',
    blue: 'contentInfo',
    gold: 'contentWarning',
} as const;

type FolderIconProps = {
    folder: Pick<AccountFolder, 'icon'>;
    size: number;
};

export const FolderIcon = ({ folder: { icon = 'green' }, size }: FolderIconProps) =>
    isArrayMember(icon, folderColors) ? (
        <Icon as={FolderOpenIcon} color={colors[icon]} size={size} />
    ) : (
        <span aria-hidden="true" style={{ fontSize: size, lineHeight: 1 }}>
            {icon}
        </span>
    );
