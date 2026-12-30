import { useBitcoinAmountUnit } from '@suite/amount';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { UNIT_LABELS, UNIT_OPTIONS } from '@suite-common/suite-constants';
import { type PROTO } from '@trezor/connect';
import { SectionItem } from '@trezor/product-components';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';

export const BitcoinAmountUnit = () => {
    const { bitcoinAmountUnit, setBitcoinAmountUnits } = useBitcoinAmountUnit();

    type HandleUnitsChangeParams = { value: PROTO.AmountUnit };

    const handleUnitsChange = ({ value }: HandleUnitsChangeParams) => setBitcoinAmountUnits(value);

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.BitcoinAmountUnit}
            title={<Translation id="TR_BTC_UNITS" />}
            actions={
                <SectionItem.Select
                    value={{
                        label: UNIT_LABELS[
                            bitcoinAmountUnit as PROTO.AmountUnit.BITCOIN | PROTO.AmountUnit.SATOSHI
                        ],

                        value: bitcoinAmountUnit,
                    }}
                    options={UNIT_OPTIONS}
                    onChange={handleUnitsChange}
                    data-testid="@settings/btc-units-select"
                />
            }
        />
    );
};
