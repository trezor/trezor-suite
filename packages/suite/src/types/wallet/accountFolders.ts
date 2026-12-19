import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';

export const folderColors = ['green', 'purple', 'blue', 'gold'] as const;
export const folderEmojis = ['🏠', '💰', '🍆', '🌴', '🚀', '🔒', '💼', '🎁'] as const;
export type FolderColor = (typeof folderColors)[number];
export type FolderIconId = FolderColor | (typeof folderEmojis)[number];

export type AccountSort = 'network' | 'custom';

export type AccountFolder = {
    sort?: AccountSort;
    icon?: FolderIconId;
    id: string;
    name: string;
    accountKeys: AccountKey[];
};

export type AccountFolderLayout = {
    folders: AccountFolder[];
    looseAccountKeys: AccountKey[];
    hiddenAccountKeys: AccountKey[];
};

export type AccountReference = Pick<Account, 'symbol' | 'accountType' | 'index'>;

export type StoredAccountFolders = {
    folders: (Omit<AccountFolder, 'accountKeys'> & { accounts: AccountReference[] })[];
    looseAccounts: AccountReference[];
    looseSort?: AccountSort;
    hiddenAccounts?: AccountReference[];
    tipSeen: boolean;
};

export type AccountFoldersState = Partial<Record<StaticSessionId, StoredAccountFolders>>;
