export const showOnTrezor = {
    name: 'showOnTrezor',
    type: 'checkbox',
    value: true,
};

export const chunkify = {
    name: 'chunkify',
    type: 'checkbox',
    value: false,
};

type CreateBundleMethodParams<BatchField> = {
    name: string;
    submitButton: string;
    batch: BatchField[];
    items?: BatchField[][];
};

/**
 * Creates the variant of a method that sends several requests at once.
 */
export const createBundleMethod = <BatchField>({
    name,
    submitButton,
    batch,
    items = [batch, batch],
}: CreateBundleMethodParams<BatchField>) => ({
    name,
    submitButton,
    fields: [
        {
            name: 'bundle',
            type: 'array',
            batch: [{ type: '', fields: batch }],
            items,
        },
    ],
});
