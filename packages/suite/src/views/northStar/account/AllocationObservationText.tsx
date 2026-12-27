import { AssetName } from '@suite/assets';
import { Translation } from '@suite/intl';
import { exhaustive } from '@trezor/type-utils';

import { type AllocationObservation } from './accountAllocationUtils';

type AllocationObservationTextProps = {
    observation: AllocationObservation;
};

/** One fact about the account's spread. It states the number and leaves the judgement out. */
export const AllocationObservationText = ({ observation }: AllocationObservationTextProps) => {
    switch (observation.kind) {
        case 'concentration':
            return (
                <Translation
                    id="TR_NS_ALLOCATION_CONCENTRATION"
                    values={{
                        percent: observation.percent,
                        asset: (
                            <AssetName
                                networkSymbol={observation.networkSymbol}
                                contractAddress={observation.contractAddress}
                            />
                        ),
                    }}
                />
            );
        case 'stablecoins':
            return (
                <Translation
                    id="TR_NS_ALLOCATION_STABLECOINS"
                    values={{ percent: observation.percent }}
                />
            );
        case 'unpriced':
            return (
                <Translation id="TR_NS_ALLOCATION_UNPRICED" values={{ count: observation.count }} />
            );
        default:
            return exhaustive(observation);
    }
};
