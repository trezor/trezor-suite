import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { type AssetTableState } from '@suite-common/assets';
import { type AccountKey } from '@suite-common/wallet-types';
import { Button, Icon, Row, Table, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretDownIcon, CaretUpIcon, EyeSlashIcon, WalletIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { type AccountFolder } from '#src/types/wallet/accountFolders';
import { FolderIcon } from '#src/views/accountFolders/FolderIcon';
import { selectAccountFolderAssets } from '#src/views/accountFolders/detail/accountFolderSelectors';

import { PortfolioAccountRow } from './PortfolioAccountRow';
import { PortfolioRowLink } from './PortfolioRowLink';
import { PortfolioValue } from './PortfolioValue';

type PortfolioGroupProps = {
    folder?: AccountFolder;
    accountKeys: AccountKey[];
    isHidden?: boolean;
};

export const PortfolioGroup = ({ folder, accountKeys, isHidden }: PortfolioGroupProps) => {
    const { dispatch } = useServices(injectDispatch);
    const [isExpanded, setIsExpanded] = useState(false);
    const { total, isApproximate } = useSelector((state: AssetTableState) =>
        selectAccountFolderAssets(state, accountKeys),
    );
    const toggle = () => setIsExpanded(open => !open);
    const open = folder
        ? () =>
              dispatch(
                  gotoThunk({ routeName: 'suite-account-folder', params: { folderId: folder.id } }),
              )
        : toggle;

    const count = <Translation id="TR_ACCOUNT_COUNT" values={{ count: accountKeys.length }} />;

    return (
        <>
            <Table.Row onClick={open} data-testid="@dashboard/portfolio/group">
                <Table.Cell>
                    <PortfolioRowLink type="button" aria-expanded={folder ? undefined : isExpanded}>
                        <Row gap={12}>
                            {folder ? (
                                <FolderIcon folder={folder} size={24} />
                            ) : (
                                <Icon
                                    as={isHidden ? EyeSlashIcon : WalletIcon}
                                    size={24}
                                    priority="secondary"
                                />
                            )}
                            <Text typographyStyle="body-md-strong" ellipsisLineCount={1}>
                                {folder ? (
                                    folder.name
                                ) : (
                                    <Translation
                                        id={
                                            isHidden
                                                ? 'TR_ACCOUNT_FOLDERS_HIDDEN_ACCOUNTS'
                                                : 'TR_NO_FOLDER'
                                        }
                                    />
                                )}
                            </Text>
                        </Row>
                    </PortfolioRowLink>
                </Table.Cell>
                <Table.Cell>
                    {accountKeys.length > 0 ? (
                        <Button
                            size="small"
                            priority="secondary"
                            intent="neutral"
                            iconRight={isExpanded ? CaretUpIcon : CaretDownIcon}
                            aria-expanded={isExpanded}
                            data-testid="@dashboard/portfolio/expand"
                            onClick={event => {
                                event.stopPropagation();
                                toggle();
                            }}
                        >
                            {count}
                        </Button>
                    ) : (
                        count
                    )}
                </Table.Cell>
                <PortfolioValue total={total} isApproximate={isApproximate} hasDetail={!!folder} />
            </Table.Row>
            {isExpanded &&
                accountKeys.map(key => <PortfolioAccountRow key={key} accountKey={key} isNested />)}
        </>
    );
};
