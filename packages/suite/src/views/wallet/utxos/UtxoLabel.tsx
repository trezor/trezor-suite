import { Translation, useTranslation } from '@suite/intl';
import { Labeling } from '@suite/labeling';
import { type Account } from '@suite-common/wallet-types';
import { getUtxoOutpoint } from '@suite-common/wallet-utils';
import { Box, Icon } from '@trezor/components';
import { type AccountUtxo } from '@trezor/connect';
import { TagFilledIcon, TagIcon } from '@trezor/icons';

type UtxoLabelProps = {
    account: Account;
    output: AccountUtxo;
    label?: string;
};

export const UtxoLabel = ({ account, output, label }: UtxoLabelProps) => {
    const { translationString } = useTranslation();
    const { txid, vout } = output;

    return (
        <Box onClick={event => event.stopPropagation()}>
            <Labeling
                deviceStaticSessionId={account.deviceState}
                displayValue={<Translation id="TR_LABELING_ADD_LABEL" />}
                payload={{
                    type: 'outputLabel',
                    entityKey: account.key,
                    txid,
                    outputIndex: `${vout}`,
                    defaultValue: getUtxoOutpoint(output),
                    networkSymbol: account.symbol,
                    accountDescriptor: account.descriptor,
                }}
                gap={6}
                leftAddon={
                    <Icon
                        as={label ? TagFilledIcon : TagIcon}
                        intent="neutral"
                        priority="secondary"
                        size={12}
                    />
                }
                placeholder={translationString('TR_LABELING_OUTPUT_LABEL')}
                maxWidth={200}
                data-testid="@wallet/utxos/label"
            >
                {label}
            </Labeling>
        </Box>
    );
};
