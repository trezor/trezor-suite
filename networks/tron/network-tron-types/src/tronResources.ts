/** The resources a Tron account stakes TRX for. */
export const TRON_RESOURCE_TYPES = ['bandwidth', 'energy'] as const;

export type TronResourceType = (typeof TRON_RESOURCE_TYPES)[number];
