import {
    PositiveNumber,
    String,
    Unknown,
    array,
    lessThanOrEqualTo,
    literal,
    object,
    record,
    regex,
    typeErrorToIssues,
    union,
} from '@evolu/common';

const BtcSwapComposeAmount = union(
    object(
        { kind: literal('percent'), value: lessThanOrEqualTo(100)(PositiveNumber) },
        record(String, Unknown),
    ),
    object(
        { kind: literal('sats'), value: regex('Sats', /^[1-9]\d*$/)(String) },
        record(String, Unknown),
    ),
);

const BtcSwapComposeOutput = union(
    object(
        { type: literal('opreturn'), dataHex: regex('DataHex', /^(?:[0-9a-fA-F]{2})+$/)(String) },
        record(String, Unknown),
    ),
    object({ type: literal('payment'), amount: BtcSwapComposeAmount }, record(String, Unknown)),
);

const BtcSwapComposeTemplate = object(
    { extraOutputs: array(BtcSwapComposeOutput) },
    record(String, Unknown),
);

export const parseBtcSwapComposeTemplate = (rawTemplate: unknown) => {
    const result = BtcSwapComposeTemplate.fromUnknown(rawTemplate);

    if (!result.ok) {
        console.error(
            '[parseBtcSwapComposeTemplate]',
            typeErrorToIssues(BtcSwapComposeTemplate, result.error),
        );

        return undefined;
    }

    return result.value;
};
