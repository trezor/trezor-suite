import { type ReactNode, useRef } from 'react';
import { useSelector } from 'react-redux';

import { type AccountAssetSelection, useAccountAssetPickerSections } from '@suite/account';
import { AssetPickerList } from '@suite/assets';
import { Translation } from '@suite/intl';
import { selectSelectedDevice } from '@suite-common/device';
import { toTokenAddress } from '@suite-common/tokens';
import { Box, Modal } from '@trezor/components';
import { useCurrentRef } from '@trezor/react-utils';

import { globalSendReceiveFiltersSelectors } from '#src/slices/wallet/globalSendReceiveFilters';

import { GlobalSendReceiveAssetSearch } from '../GlobalSendReceiveAssetSearch/GlobalSendReceiveAssetSearch';
import { type GlobalSendTarget } from '../types';
import { GlobalSendEmptyState } from './GlobalSendEmptyState';
import { useAccountWithTokensOptions } from './hooks/useAccountWithTokensOptions';
import { type SendTargetOptionsState, selectSendTargetOptions } from './selectSendTargetOptions';

const getTestId = ({ account, token }: AccountAssetSelection, isInGroup: boolean) => {
    if (isInGroup) return undefined;

    const prefix = `@asset-picker/send/option/${account.accountType}/${account.symbol}/${account.index}`;

    return token ? `${prefix}/token/${token.symbol}` : prefix;
};

type GlobalSendModalProps = {
    targets?: readonly GlobalSendTarget[];
    description?: ReactNode;
    onCancel: (filledSearch: boolean) => void;
    onSubmit: (target: GlobalSendTarget, filledSearch: boolean) => void;
};

export function GlobalSendModal({
    targets,
    description,
    onCancel,
    onSubmit,
}: GlobalSendModalProps) {
    const networkSymbolFilter = useSelector(globalSendReceiveFiltersSelectors.selectNetworkSymbol);
    const searchFilter = useSelector(globalSendReceiveFiltersSelectors.selectSearch);
    const filledSearch = useSelector(globalSendReceiveFiltersSelectors.filledSearch);
    const device = useSelector(selectSelectedDevice);
    const submitRef = useCurrentRef(onSubmit);
    const listRef = useRef<HTMLDivElement>(null);

    const accountsWithTokens = useAccountWithTokensOptions({
        networkSymbolFilter,
        staticSessionId: device?.state?.staticSessionId ?? null,
    });
    const targetOptions = useSelector((state: SendTargetOptionsState) =>
        selectSendTargetOptions(state, targets),
    );
    const sections = useAccountAssetPickerSections({
        accounts: targetOptions ?? accountsWithTokens,
        search: targetOptions ? '' : searchFilter,
        getTestId,
    });

    const handleAssetClick = ({ account, token }: AccountAssetSelection) => {
        const target = token
            ? { account, contractAddress: toTokenAddress(token.contract) }
            : { account };
        submitRef.current?.(target, filledSearch);
    };

    return (
        <Modal
            width={600}
            padding={{ horizontal: 0, top: 16 }}
            heading={<Translation id="SEND_TRANSACTION" />}
            description={description}
            onCancel={() => onCancel(filledSearch)}
        >
            {targetOptions === undefined && (
                <Box padding={{ horizontal: 16, bottom: 8 }}>
                    <GlobalSendReceiveAssetSearch
                        placeholder="TR_SEND_SEARCH"
                        listRef={listRef}
                        modal="send"
                    />
                </Box>
            )}
            <AssetPickerList
                sections={sections}
                onSelect={handleAssetClick}
                emptyState={<GlobalSendEmptyState />}
                ref={listRef}
            />
        </Modal>
    );
}
