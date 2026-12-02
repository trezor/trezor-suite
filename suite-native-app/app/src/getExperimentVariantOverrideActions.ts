import { ExperimentId, messageSystemActions } from '@suite-common/message-system';
import { parseJSON, typedObjectKeys } from '@trezor/utils';

/**
 * Builds actions pinning experiment variants passed by E2E tests as a launch argument keyed by
 * experiment name, e.g. `{ "assetFirstHomeTableMobile": "B" }`. Unknown names are ignored.
 */
export const getExperimentVariantOverrideActions = (experimentVariants: unknown) => {
    // Detox passes a serialized value, but react-native-launch-arguments parses it into an object.
    const parsedExperimentVariants =
        typeof experimentVariants === 'string' ? parseJSON(experimentVariants) : experimentVariants;

    if (typeof parsedExperimentVariants !== 'object' || parsedExperimentVariants === null) {
        return [];
    }

    const variantsByName = new Map<string, unknown>(Object.entries(parsedExperimentVariants));

    return typedObjectKeys(ExperimentId).flatMap(experimentName => {
        const variant = variantsByName.get(experimentName);

        return typeof variant === 'string'
            ? [
                  messageSystemActions.setExperimentVariantOverride({
                      id: ExperimentId[experimentName],
                      variant,
                  }),
              ]
            : [];
    });
};
