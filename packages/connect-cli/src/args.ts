export const HELP = `@trezor/connect CLI arguments:

  Transport options (default: usb)
    yarn workspace @trezor/connect-cli [usb | bridge | udp | bluetooth]

  TrezorConnect logs (default: disabled)
    --debug                                   Enable TrezorConnect logs

  Interaction options (default: disabled)
    --debuglink                               Enable DebugLink decisions
                                                --debuglink           All decisions resolved
                                                --debuglink=pairing   THP pairing resolved
                                                --debuglink=button    Button_Request resolved
    --debuglink-delay=<delay>                 Delay automatic DebugLink button confirmation
                                                Examples: 5000, 5000ms

  THP Credentials options (default: none)
    --credentials                             Use THP credentials no autoconnect
    --autoconnect                             Use THP autoconnect credentials
                                                Run --test=get-credentials to create autoconnect credentials
                                                Credentials are stored in "thp-state.dat"

  THP Pairing methods (default: code)
    --pairing=code | qr | nfc | skip

  Passphrase
    --passphrase=<value>                      Use passphrase value (default: empty string)
    --passphrase-on-device                    Enter passphrase on device instead of host
    --cancel-passphrase                       Cancel the call when passphrase is requested
    --cancel-passphrase-ui                    Respond with missing payload (tests error handling)

  Method (default: GetAddress)
    --method=<name>                           Run TrezorConnect method
                                                --method=none (retrieve device Features and exit)
                                                --method=fw-update
                                                --method=get-credentials
                                                --method=get-account-info
                                                --method=get-features
                                                --method=apply-settings
                                                --method=authenticate-device
                                                --method=nostr-get-public-key
                                                --method=nostr-sign-event
                                                --method=ward_add       (wired, --queue only)
                                                --method=ward_backup    (wired, --queue only)
                                                --method=ward_restore   (wired, --queue only)
                                                --method=ward_delete     (wired, --queue only)
                                                --method=ward_display   (wired, --queue only)
                                                --method=ward_flush     (wired, --wardd only)
                                                --method=ward_reset_app (wired, no flags)
                                                --method=ward_sync      (wired, --wardd only)
                                                --method=ward_status    (wired, --wardd only)
                                                --method=ward_update    (not wired yet)
    --params=<json>                           Extra params passed to the method (JSON object)
                                                --params='{"use_passphrase": true}'

  WARD options (default: disabled)
                                              WARD's messages are experimental: the device needs
                                                experimental features enabled (emu.py
                                                --experimental, or trezorctl set
                                                experimental-features on). This CLI does not turn
                                                them on.
    --queue                                   Operate on the device's own queue instead of the
                                                tree. It picks a different wire message --
                                                WardQueueSetEntry rather than WardSetEntry -- so
                                                the change is HELD on the device and published
                                                later; the applying request refuses without a
                                                synced session rather than queueing silently.
                                                --method=ward_add --params='{"scope":"example.com","value":"secret"}'

  WARD entry flags (an alternative to --params, and required by backup/restore)
    --appid=<domain>                          Domain that owns the entry
    --ident=<key>                             Key within that domain (e.g. an address)
    --value=<value>                           Value to queue (ward_add)
    --entry=<0x...>                           A backup from ward_backup (ward_restore)
    --target=<VAR>                            ward_backup only: print VAR=0x... on stdout instead
                                                of the blob, for eval "$(... --target=VAR)"
    --compact                                 ward_add/ward_restore: keep a hash of the identity on
                                                the device instead of the identity itself. Smaller
                                                record; publishing it then needs the entry named.
                                                Values are taken verbatim -- unlike other flags
                                                they are NOT lowercased, because the device hashes
                                                appid and ident.

  Showing an entry
    --method=ward_display --queue --appid=example.com --ident=addr1
                                              Shows on the DEVICE what the device itself holds for
                                                that key, and reports the value plus whether it is
                                                a change still QUEUED here (pending) or a copy of
                                                something WARD already holds. Never prints the
                                                restore MAC -- exporting one is ward_backup.
                                                Without --queue the read is pulled and verified
                                                against a synced session. That needs a host store
                                                this CLI does not have, so it refuses rather than
                                                guessing.

    --then=<ward method>                      Run a second WARD command in the same PROCESS, on the
                                                same --appid/--ident, once the first has finished.
                                                Useful for a write and the read of what it wrote:
                                                one connection, one channel, one daemon. It does NOT
                                                share the device's WARD sync latch -- connect opens
                                                a new device session per method call -- so the
                                                second operation syncs again.
                                                --method=ward_add --queue ... --then=ward_display

  Who may use WARD at all
    --method=ward_reset_app                   The device PINS the first app to send it a WARD
                                                message, on a held confirmation, and refuses every
                                                other host from then on -- one app per device,
                                                chosen by the user. This retires that pin, so the
                                                next app to ask claims the role. Needs no --queue
                                                and no --wardd: it reads nothing and publishes
                                                nothing, and it is the one WARD command that still
                                                works when the pinned app cannot ask. Discards no
                                                entry, queued change or root.

  Through wardd, the local WARD service (packages/wardd)
    --wardd[=<socket>]                        Hand WARD's tree operations to wardd, which holds the
                                                replica (in Evolu) and drives the device; this CLI
                                                only carries messages on the device's session. Also
                                                registers wardd as connect's wardProvider.
    --wardd-token=<token>                     wardd's pairing token, or
    --wardd-token-file=<path>                   the file holding it (default ~/.trezor-ward/token,
                                                where wardd writes it)
    --method=ward_sync --wardd=...            Bring the device to the WM's head: one round that
                                                carries the WM's attestation, the device walking
                                                the chain back to its own head.
    --method=ward_sync --wardd=... --rejoin   A device off the WM's history (a fork) is refused
                                                with needs_rejoin; --rejoin asks to discard its
                                                changes above the fork, confirmed on the device.
    --method=ward_flush --wardd=... [--batch=N]
                                              Publish EVERYTHING queued, syncing after each, in one
                                                device session; --batch folds up to N (max 8) changes
                                                into one transition.
    --method=ward_status --wardd=...          The replica's head and the WM's.
    --suite-sync=<local|dev|prod>             With ward_sync/ward_flush/ward_status --wardd: wardd
                                                replicates through this Suite Sync (start it with the
                                                same --suite-sync). Fetches the device's delegated
                                                Suite Sync key, opens the wallet's Evolu store, funds
                                                the WARD owner from the device's quota when wardd
                                                reports it short, and adds 'storage' to the result:
                                                whether records reach other hosts, and if not, why.
    --quota-manager=<url>                     The same, for a wardd started with --relay and
                                                --quota-manager.

  Backing the queue up (both --queue only)
    --method=ward_backup --queue --appid=example.com --ident=addr1
                                              Prints 0x... -- the queued change, with a MAC the
                                                device made, so it can be handed back later.
    --method=ward_restore --queue --entry=0x...
                                              Puts that change back into the queue. The device
                                                verifies the MAC before it shows or writes anything.
    --method=ward_delete --queue --appid=example.com --ident=addr1
                                              Discards the change QUEUED on the device for that
                                                key, confirmed on its screen. Reports missing when
                                                there was none -- that is an answer, not an error
                                                -- and a copy the device keeps stays.
    --local-copy                              ward_delete --queue: remove ANY record the device
                                                holds for the key -- a queued change, a pinned
                                                copy or an unreadable record -- each confirmed on
                                                its own screen. Reports what was removed.
`;

// Flags whose value must survive EXACTLY as typed. Everything else is lowercased for convenience,
// which is fine for a method name and wrong for a value the device hashes: `--appid=TEST` lowercased
// derives a different entry_key than the same entry written any other way, and nothing would say so.
const VERBATIM_FLAGS = [
    'params',
    'appid',
    'ident',
    'value',
    'entry',
    'target',
    'wardd-token',
    'wardd-token-file',
    'quota-manager',
];
// --compact and --local-copy take no value, so they need no place in VERBATIM_FLAGS above.

// read and parse application arguments
const parseArgv = () => {
    const argv = process.argv.slice(2);
    const keys: string[] = [];
    const result: Record<string, any> = { _: keys };

    const add = (key: string, next?: string) =>
        next && !next.startsWith('-') && keys.push(key) > -1
            ? ((result[key] = next), true)
            : ((result[key] = true), false);

    for (let i = 0; i < argv.length; i++) {
        const nextIndex = i + 1;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const arg: string = argv[i];
        if (arg.startsWith('--')) {
            const key = arg.slice(2);
            if (key.includes('=')) {
                const [preKey, ...rest] = key.split('=');
                // @ts-expect-error: indexing with noUncheckedIndexedAccess
                const k: string = preKey;
                const v = rest.join('=');
                add(k, VERBATIM_FLAGS.includes(k) ? v : v.toLowerCase());
            } else if (add(key, argv[i + 1])) i++;
        } else if (arg.startsWith('-') && arg.length === 2) {
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const flag: string = arg[1];
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const nextArg: string = argv[nextIndex];
            if (add(flag, nextArg)) i++;
        } else {
            keys.push(arg);
        }
    }

    return result;
};

export const args = parseArgv();
