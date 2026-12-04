/**
 * The oldest OS kernel versions Trezor Suite desktop supports, inclusive.
 * Linux has no requirement, because app support is not so much dependent on kernel version, but other factors like glibc, x11/wayland etc.
 * This should generally follow Electron's support, unless we have specific stricter requirements (hasn't happenned so far):
 * https://github.com/electron/electron#platform-support
 *
 * The kernel version is meant to go to `minimumSystemVersion` in the update manifests `latest*.yml`.
 * `electron-updater` then takes care of comparing it with `os.release()` to reject the update, if it is unsupported.
 *
 * Note that on macOS, kernel version is called "Darwin version", and it is NOT the same as marketing version.
 * - For example macOS 13 has Darwin 22, while macOS 26 has Darwin 25.
 * - Windows 10 and 11 both report kernel version `10.0.<build>`. Fortunately, we have no need to distinguish them,
 *   as both are supported, and Chromium doesn't run at all on win < 10.
 */
export const minimumSystemKernelVersions = {
    mac: '22.0.0', // Corresponds to macOS 13
    win: '10.0.0',
};
