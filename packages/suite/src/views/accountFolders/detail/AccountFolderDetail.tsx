import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { type AssetTableState } from '@suite-common/assets';
import { Badge, Banner, Button, Card, Column, Row, Table, Tabs, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { noop } from '@trezor/utils';

import { type AccountFolder } from '#src/types/wallet/accountFolders';

import { FolderAllocation } from './FolderAllocation';
import { FolderAssetRow } from './FolderAssetRow';
import { selectAccountFolderAssets } from './accountFolderSelectors';

type AccountFolderDetailProps = {
    folder: AccountFolder;
    actions: ReactNode;
};

export const AccountFolderDetail = ({ folder, actions }: AccountFolderDetailProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { assets, total, isApproximate, hasFailedAccounts } = useSelector(
        (state: AssetTableState) => selectAccountFolderAssets(state, folder.accountKeys),
    );

    if (folder.accountKeys.length === 0) {
        return (
            <Card>
                <Column gap={16} alignItems="center" padding={{ vertical: 32 }}>
                    <Text intent="neutral" priority="secondary">
                        <Translation id="TR_FOLDER_EMPTY" />
                    </Text>
                    <Button
                        onClick={() => dispatch(gotoThunk({ routeName: 'suite-manage-accounts' }))}
                    >
                        <Translation id="TR_MANAGE_ACCOUNTS" />
                    </Button>
                </Column>
            </Card>
        );
    }

    return (
        <Column gap={16} data-testid="@account-folder/detail">
            {hasFailedAccounts && (
                <Banner
                    intent="warning"
                    description={<Translation id="TR_FOLDER_PARTIAL_BALANCE" />}
                />
            )}
            <FolderAllocation
                assets={assets}
                total={total}
                isApproximate={isApproximate}
                actions={actions}
            />
            <Tabs activeItemId="assets" isDisabled hasBorder>
                <Tabs.Item id="assets" onClick={noop}>
                    <Row gap={8}>
                        <Translation id="TR_GLOBAL_RECEIVE_ASSETS_TAB" />
                        <Badge size="small" intent="brand">
                            {assets.length}
                        </Badge>
                    </Row>
                </Tabs.Item>
                <Tabs.Item id="transactions" onClick={noop}>
                    <span aria-disabled="true">
                        <Translation id="TR_ALL_TRANSACTIONS" />
                    </span>
                </Tabs.Item>
            </Tabs>
            {assets.length > 0 ? (
                <Card paddingType="none">
                    <Table
                        isRowHighlightedOnHover
                        colWidths={[{ minWidth: '180px' }, { width: '30%' }, { width: '25%' }]}
                    >
                        <Table.Header>
                            <Table.Row>
                                <Table.Cell>
                                    <Translation id="TR_ASSET" />
                                </Table.Cell>
                                <Table.Cell align="end">
                                    <Translation id="TR_BALANCE" />
                                </Table.Cell>
                                <Table.Cell align="end">
                                    <Translation id="TR_FOLDER_ASSET_VALUE" />
                                </Table.Cell>
                            </Table.Row>
                        </Table.Header>
                        <Table.Body>
                            {assets.map(asset => (
                                <FolderAssetRow key={asset.assetKey} asset={asset} />
                            ))}
                        </Table.Body>
                    </Table>
                </Card>
            ) : (
                !hasFailedAccounts && (
                    <Card>
                        <Row justifyContent="center">
                            <Translation id="TR_FOLDER_NO_ASSETS" />
                        </Row>
                    </Card>
                )
            )}
        </Column>
    );
};
