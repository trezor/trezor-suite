export type StakingErrorReportLevel = 'fatal' | 'error' | 'warning';

export type StakingErrorReportContext = {
    /** Searchable, non-sensitive labels: an error code, a kind, a source. Never a value of the account. */
    tags: Record<string, string>;
    /** The report's own severity, where it is not the reporter's default. */
    level?: StakingErrorReportLevel;
};

/**
 * Where a product reports what it cannot handle itself, as the Tron vote's txid report failing
 * or a pushed txid differing from the signed one. The apps back it with their Sentry client.
 * Both members take a fixed text, never an upstream error: its message or cause may carry a txid
 * or an address, which must not leave the device.
 * @serviceContract
 */
export type StakingErrorReporter = {
    captureMessage: (message: string, context: StakingErrorReportContext) => void;
    /** Reported as an exception event built from the text, as the legacy Tron reports were. */
    captureException: (message: string, context: StakingErrorReportContext) => void;
};

export type StakingErrorReporterDep = {
    errorReporter: StakingErrorReporter;
};
