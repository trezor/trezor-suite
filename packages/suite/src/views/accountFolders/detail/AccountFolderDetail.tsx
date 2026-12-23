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

import { FolderIcon } from '../FolderIcon';
import { AssetAllocation } from './AssetAllocation';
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

    const isEmpty = assets.length === 0 && !hasFailedAccounts;

    return (
        <Column gap={16} data-testid="@account-folder/detail">
            {hasFailedAccounts && (
                <Banner
                    intent="warning"
                    description={<Translation id="TR_FOLDER_PARTIAL_BALANCE" />}
                />
            )}
            <AssetAllocation
                variant="folder"
                assets={assets}
                total={total}
                isApproximate={isApproximate}
                emptyState={
                    isEmpty ? (
                        <Column alignItems="center" gap={16}>
                            <FolderIcon folder={folder} size={48} />
                            <Text align="center" intent="neutral" priority="secondary">
                                <Translation
                                    id={
                                        folder.accountKeys.length === 0
                                            ? 'TR_FOLDER_EMPTY'
                                            : 'TR_FOLDER_NO_ASSETS'
                                    }
                                />
                            </Text>
                        </Column>
                    ) : null
                }
                actions={
                    <Row gap={8} justifyContent={isEmpty ? 'center' : 'flex-start'} flexWrap="wrap">
                        {actions}
                        {isEmpty && (
                            <Button
                                intent="neutral"
                                priority="secondary"
                                onClick={() =>
                                    dispatch(gotoThunk({ routeName: 'suite-manage-accounts' }))
                                }
                            >
                                <Translation id="TR_MANAGE_ACCOUNTS" />
                            </Button>
                        )}
                    </Row>
                }
            />
            {assets.length > 0 && (
                <>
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
                    <Card paddingType="none">
                        <Table
                            isRowHighlightedOnHover
                            colWidths={[
                                { minWidth: '180px' },
                                { width: '20%' },
                                { width: '26%' },
                                { width: '20%' },
                            ]}
                        >
                            <Table.Header>
                                <Table.Row>
                                    <Table.Cell>
                                        <Translation id="TR_ASSET" />
                                    </Table.Cell>
                                    <Table.Cell align="end">
                                        <Translation id="TR_EXCHANGE_RATE" />
                                    </Table.Cell>
                                    <Table.Cell align="end" padding={{ vertical: 12, right: 40 }}>
                                        <Translation id="TR_BALANCE" />
                                    </Table.Cell>
                                    <Table.Cell align="end" padding={{ vertical: 12, right: 48 }}>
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
                </>
            )}
        </Column>
    );
};
