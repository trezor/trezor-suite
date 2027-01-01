import { useState } from 'react';
import { useSelector } from 'react-redux';

import {
    type SelectAddressLabelsForAccountState,
    selectAddressLabelsForAccount,
} from '@suite/address';
import { AssetSearch } from '@suite/assets';
import { Translation, useTranslation } from '@suite/intl';
import { normalizeForSearch } from '@suite-common/suite-utils';
import { type Account } from '@suite-common/wallet-types';
import { type Address } from '@trezor/blockchain-link-types';
import { Column, Modal } from '@trezor/components';

import { ReceiveUtxoAddressList } from './ReceiveUtxoAddressList';
import { useReceiveContext } from '../ReceiveContext/receiveContext';
import { ReceiveEmptyState } from '../ReceiveEmptyState/ReceiveEmptyState';

const MAX_UNUSED_ADDRESSES = 1;

type ReceiveUtxoAddressModalProps = {
    account: Account;
    onSelectAddress: (address: string) => void;
};

export const ReceiveUtxoAddressModal = ({
    account,
    onSelectAddress,
}: ReceiveUtxoAddressModalProps) => {
    const { addresses } = account;
    const unusedAddresses = addresses?.unused.slice(0, MAX_UNUSED_ADDRESSES) ?? [];
    // Used addresses come oldest first; list the newest first, like the receive history.
    const usedAddresses = addresses?.used.toReversed() ?? [];

    const accountAddresses = [...usedAddresses, ...unusedAddresses].map(({ address }) => address);

    const addressLabels = useSelector((state: SelectAddressLabelsForAccountState) =>
        selectAddressLabelsForAccount(state, {
            addresses: accountAddresses,
            accountKey: account.key,
            deviceStaticId: account.deviceState,
        }),
    );
    const [search, setSearch] = useState('');
    const { translationString } = useTranslation();
    const receiveContext = useReceiveContext();

    const query = normalizeForSearch(search);
    const matchesQuery = ({ address, path }: Address) =>
        normalizeForSearch(address).includes(query) ||
        normalizeForSearch(path).includes(query) ||
        normalizeForSearch(addressLabels[address] ?? '').includes(query);

    const matchingUsedAddresses = usedAddresses.filter(matchesQuery);
    const matchingUnusedAddresses = unusedAddresses.filter(matchesQuery);
    const hasNoResults = matchingUsedAddresses.length === 0 && matchingUnusedAddresses.length === 0;

    const handleSelectAddress = (address: string) => {
        onSelectAddress(address);
        receiveContext.close();
    };

    return (
        <Modal
            data-testid="@trading/bitcoin-receive-address-modal"
            heading={<Translation id="TR_BUY_RECEIVING_ADDRESS" />}
            onCancel={receiveContext.close}
            onBackClick={() => receiveContext.open('accountModal')}
            width={480}
        >
            <Column gap={24}>
                <AssetSearch
                    searchPlaceholder={translationString('TR_SEARCH')}
                    search={search}
                    setSearch={setSearch}
                />

                {hasNoResults ? (
                    <ReceiveEmptyState
                        title={<Translation id="TR_TRADING_RECEIVE_ADDRESS_NOT_FOUND_TITLE" />}
                        text={<Translation id="TR_TRADING_RECEIVE_ADDRESS_NOT_FOUND_TEXT" />}
                    />
                ) : (
                    <>
                        <ReceiveUtxoAddressList
                            account={account}
                            addresses={matchingUnusedAddresses}
                            addressLabels={addressLabels}
                            title={<Translation id="TR_TRADING_RECEIVE_ADDRESS_NEW_ADDRESS" />}
                            onSelect={handleSelectAddress}
                        />

                        <ReceiveUtxoAddressList
                            account={account}
                            addresses={matchingUsedAddresses}
                            addressLabels={addressLabels}
                            title={<Translation id="TR_TRADING_RECEIVE_ADDRESS_USED_ADDRESSES" />}
                            onSelect={handleSelectAddress}
                        />
                    </>
                )}
            </Column>
        </Modal>
    );
};
