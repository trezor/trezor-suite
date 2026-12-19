import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { Card, Table } from '@trezor/components';

import {
    selectAccountFolders,
    selectHiddenAccountKeys,
    selectLooseAccountKeys,
} from '#src/reducers/wallet/accountFolders';

import { PortfolioAccountRow } from './PortfolioAccountRow';
import { PortfolioGroup } from './PortfolioGroup';

export const HomeAccountsTable = () => {
    const folders = useSelector(selectAccountFolders);
    const hidden = useSelector(selectHiddenAccountKeys);
    const loose = useSelector(selectLooseAccountKeys);
    const hasGroups = folders.length > 0 || hidden.length > 0;

    return (
        <Card paddingType="none" data-testid="@dashboard/portfolio">
            <Table
                isRowHighlightedOnHover
                colWidths={[
                    { minWidth: '180px' },
                    { width: '24%' },
                    { width: '20%' },
                    { width: '22%' },
                ]}
            >
                <Table.Header>
                    <Table.Row>
                        <Table.Cell>
                            <Translation
                                id={hasGroups ? 'TR_ACCOUNTS_AND_FOLDERS' : 'TR_ACCOUNT'}
                            />
                        </Table.Cell>
                        <Table.Cell>
                            <Translation id="TR_FOLDER_HOLDINGS" />
                        </Table.Cell>
                        <Table.Cell align="end">
                            <Translation id="TR_FOLDER_ALLOCATION" />
                        </Table.Cell>
                        <Table.Cell align="end" padding={{ vertical: 12, right: 48 }}>
                            <Translation id="TR_FOLDER_ASSET_VALUE" />
                        </Table.Cell>
                    </Table.Row>
                </Table.Header>
                <Table.Body>
                    {folders.map(folder => (
                        <PortfolioGroup
                            key={folder.id}
                            folder={folder}
                            accountKeys={folder.accountKeys}
                        />
                    ))}
                    {hasGroups && loose.length > 0 && <PortfolioGroup accountKeys={loose} />}
                    {!hasGroups &&
                        loose.map(key => <PortfolioAccountRow key={key} accountKey={key} />)}
                    {hidden.length > 0 && <PortfolioGroup accountKeys={hidden} isHidden />}
                </Table.Body>
            </Table>
        </Card>
    );
};
