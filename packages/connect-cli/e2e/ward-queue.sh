#!/usr/bin/env bash
#
# The WARD queue, end to end: queue a change, show it, back it up, discard it, put it back.
#
# ONE APP, PINNED. The device grants the WARD role to the first app that asks and refuses every
# other host from then on, so this script pairs once at step 0 and reuses that credential for every
# call -- the host static key is what the device pins, and it comes from the credential. Step 1b
# checks the other half by asking WITHOUT it. A run interrupted part way leaves the pin in place; the
# next run pairs afresh and would be refused, so wipe the emulator profile between runs (as this
# script already assumes) or clear the pin with `--method=ward_reset_app`.
#
# THIS SCRIPT STANDS IN FOR THE WARD APP, which invokes WARD's user-facing operations over the
# WALLET channel -- where they belong, since that app stands in for what a wallet will do itself.
# The queue is the device's OWN store, so the whole arc runs with no backend at all. See
# `docs/ward/ward-channels.md` in trezor-firmware.
#
# WHAT THIS PROVES that unit tests cannot. The blob is produced by the device and consumed by the
# device, and its MAC is what makes a restore acceptable -- so the only honest check of the pair is a
# real round trip against real firmware. It also pins the case sensitivity of --appid/--ident, which
# is silent when broken: a lowercased identifier derives a DIFFERENT entry_key, so the entry simply
# is not found and nothing says why.
#
# Run it with the emulator wrapped around it, because emu.py exits when its stdin closes:
#
#   cd <trezor-firmware>
#   xtask build firmware -e -d --pyopt false --model t3w1 --debug-link
#   python3 core/emu.py -q -a -t -s --experimental -c bash <trezor-suite>/packages/connect-cli/e2e/ward-queue.sh
#
# WARD's messages are EXPERIMENTAL: the firmware refuses them unless the device has experimental
# features enabled. `--experimental` turns them on after emu.py loads the seed (-s); on a device
# that is already set up, `trezorctl set experimental-features on` does the same.
#
# Either model works. t3w1 gives a THP wallet channel and t3t1 a codec one, and this script probes
# which it got. What it changes is only pairing and the app pin, which are THP mechanisms.
# --debug-link either way, because every step here shows a screen that has to be confirmed.
#
# NOTE the CLI exits 1 on success (pre-existing behaviour: it prints the result and exits), so this
# script asserts on OUTPUT rather than exit codes, and cannot use `set -e`.

set -u

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SUITE="$(cd "$HERE/../../.." && pwd)"
cd "$SUITE" || exit 1

# A SERVICE build's WARD interface: the wire port plus the offset trezorlib publishes (21324 + 7).
WIRE_PORT=21324
DEBUG_PORT=21325
WARD_PORT=21331

# The emulator has to be up AND built with debuglink before anything below can work: every step that
# shows a screen needs the debug port to confirm it. Checking here rather than letting the run
# produce a page of cascading failures, which is what happens when it is missing -- the wire port
# answers, so the first few calls look like device errors instead of a setup problem.
# WHAT COUNTS AS "an emulator is there": the UDP ports are BOUND. Not that they answer -- this
# firmware does not reply to the PINGPING liveness probe that trezorlib and connect's UdpTransport
# send, so a handshake check would reject a perfectly working emulator. Binding is what actually
# predicts whether the CLI can talk to it.
#
# If neither ss nor netstat exists we say so and carry on rather than guessing: a missing tool is not
# evidence of a missing device.
port_bound() {
    if command -v ss >/dev/null 2>&1; then
        ss -lun 2>/dev/null | grep -qE "127\.0\.0\.1:$1\b"
    elif command -v netstat >/dev/null 2>&1; then
        netstat -lun 2>/dev/null | grep -qE "127\.0\.0\.1:$1\b"
    else
        echo "  (no ss/netstat -- skipping the emulator preflight)" >&2

        return 0
    fi
}

if ! port_bound "$WIRE_PORT"; then
    cat >&2 <<MSG
No emulator is listening on udp $WIRE_PORT. Start one with this script wrapped around it:

  cd <trezor-firmware>
  python3 core/emu.py -q -a -t -s --experimental -c bash <trezor-suite>/packages/connect-cli/e2e/ward-queue.sh

(emu.py exits when its stdin closes, so it has to wrap the script rather than run beside it.)
MSG
    exit 1
fi

if ! port_bound "$DEBUG_PORT"; then
    cat >&2 <<MSG
An emulator is running but it binds no DEBUGLINK port (udp $DEBUG_PORT), so nothing can confirm the
screens this script walks through -- every step that shows one would fail. Rebuild it with debuglink:

  xtask build firmware -e -d --pyopt false --model t3w1 --debug-link

(plain \`make build_unix\` binds no debug port. Either model works: t3w1 gives a THP wallet channel
and t3t1 a codec one, and this script probes which it got -- see \`wallet_protocol\`.)
MSG
    exit 1
fi

# NOT A SERVICE BUILD, and the bound interface is the only honest evidence of one: the device does not
# report which transport it serves WARD over.
if port_bound "$WARD_PORT"; then
    echo "This is a SERVICE build (udp $WARD_PORT is bound): build without" >&2
    echo "--enable-ward-service-channel for this script." >&2
    exit 1
fi

# WHICH PROTOCOL THE WALLET INTERFACE SPEAKS: a t3w1 has a THP wallet channel, a t3t1 a codec one.
#
# What the answer decides is only whether this run has a HOST IDENTITY to keep. Pairing and the app
# pin are THP mechanisms; on v1 the device cannot tell one connected application from another at
# all, and asks the user per operation instead.
#
# THE FRAMING OF THE REPLY IS NOT THE ANSWER, which is the trap here. A THP device answers
# protocol-v1 framing with a protocol-v1 `Failure(InvalidProtocol)` on purpose -- that is how it
# tells a v1 host what it is -- so both kinds of device answer with `?##`. The failure CODE is what
# separates them.
wallet_protocol() {
    python3 - "$WIRE_PORT" <<'PROBE'
import socket
import struct
import sys

_INVALID_PROTOCOL = 17  # FailureType.InvalidProtocol
_REPORT_LEN = 64

header = b"?##" + struct.pack(">HL", 0xFEFE, 0)  # a wire type registered nowhere
report = header + b"\x00" * (_REPORT_LEN - len(header))

sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.settimeout(1.0)
sock.connect(("127.0.0.1", int(sys.argv[1])))

answer = "unknown"
for _attempt in range(3):
    try:
        sock.send(report)
        reply = sock.recv(_REPORT_LEN)
    except OSError:
        continue
    if len(reply) < 9 or reply[:3] != b"?##":
        continue
    _mtype, msize = struct.unpack(">HL", reply[3:9])
    payload = reply[9 : 9 + msize]
    # A `Failure` puts `code` in field 1, so the payload begins with the varint key 0x08. Every
    # code involved here is a single byte.
    if len(payload) < 2 or payload[0] != 0x08:
        continue
    answer = "thp" if payload[1] == _INVALID_PROTOCOL else "v1"
    break

print(answer)
PROBE
}

WALLET="$(wallet_protocol)"
if [ "$WALLET" = unknown ]; then
    cat >&2 <<MSG
The wallet interface on udp $WIRE_PORT answered nothing that says which protocol it speaks, so this
run cannot tell whether to pair. That is a setup problem rather than a device one -- try again, and
if it persists check that nothing else is talking to the emulator.
MSG
    exit 1
fi

# Mixed case on purpose: these two are hashed into the entry_key and must survive verbatim.
APPID="btc_app"
IDENT="Addr1"
VALUE="queued_secret"

# ONE IDENTITY FOR THE WHOLE RUN, and it is not optional any more. The device PINS the first app to
# send it a WARD message and refuses every other host from then on (apps/ward/app_role.py) -- so a
# script whose every invocation presented a fresh key would grant the role to step 1 and be refused
# by step 2.
#
# THE PIN FOLLOWS THE HOST STATIC KEY, and that key comes from a stored credential: connect uses
# `credentials.host_static_key` when it has one and `randomBytes(32)` when it does not (see
# `handleHandshakeInit` in packages/protocol). So the run pairs ONCE below, keeps the credential in
# `src/thp-state.dat`, and passes --autoconnect everywhere -- which is also what a real app does.
#
# --pairing=skip STAYS, and it is not in conflict: it decides how a channel PAIRS, while the static
# key is chosen before that from whatever credential was loaded. Skipping keeps the run headless
# after the one real pairing below.
CLI="yarn workspace @trezor/connect-cli cli --udp --debuglink --debuglink-delay=5000ms --pairing=skip --autoconnect"
# The pairing run itself, which cannot skip -- skipped pairing issues no credential.
CLI_PAIR="yarn workspace @trezor/connect-cli cli --udp --debuglink --debuglink-delay=5000ms --pairing=code"
# Where connect-cli keeps what it is told to remember. Wiped before pairing, because a credential
# from a previous emulator names a Trezor static key this one does not have: the handshake would not
# match it, would fall back to a random host key, and the pin would refuse the second call in.
CLI_STATE="$SUITE/packages/connect-cli/src/thp-state.dat"
failures=0

# Greps the WHOLE output and only trims for display: a thrown error puts its message above Node's
# stack trace, so checking just the tail reports a pass or fail for the wrong reason.
check() {
    local label="$1" expected="$2" got="$3"
    if grep -qE "$expected" <<<"$got"; then
        echo "  ok   $label"
    else
        echo "  FAIL $label -- expected /$expected/, got:"
        grep -vE "^\s*at |^\s*$" <<<"$got" | tail -6 | sed 's/^/         /'
        failures=$((failures + 1))
    fi
}

# The other direction: some checks are about what must NOT be in the output. Same whole-output grep,
# because the thing being ruled out could appear anywhere in it.
check_not() {
    local label="$1" forbidden="$2" got="$3"
    if grep -qE "$forbidden" <<<"$got"; then
        echo "  FAIL $label -- /$forbidden/ must not appear, but did:"
        grep -E "$forbidden" <<<"$got" | head -3 | sed 's/^/         /'
        failures=$((failures + 1))
    else
        echo "  ok   $label"
    fi
}

if [ "$WALLET" = thp ]; then
    echo "0. pair once, so every call below is the SAME app to the device"
    # THE ROLE IS GRANTED ONCE AND HELD FOR THE RUN. The first WARD request pins this app after a
    # held confirmation (--debuglink presses it), and every later request is silent -- so nothing
    # below has to know the pin exists. What would go wrong without this step is not subtle: step 2
    # would be refused as "another application".
    rm -f "$CLI_STATE"
    PAIRED="$(timeout 150 $CLI_PAIR --method=get-credentials 2>&1)"
    if [ ! -s "$CLI_STATE" ]; then
        cat >&2 <<MSG
Pairing produced no credential, so every invocation below would present a different host key and the
device would refuse all but the first. Its output:

$(grep -vE "^\s*at |^\s*$" <<<"$PAIRED" | tail -8 | sed 's/^/  /')
MSG
        exit 1
    fi
    echo "  ok   credential stored in src/thp-state.dat -- the run is one app from here on"
else
    # NOTHING TO PAIR, AND NOTHING TO PIN. A codec transport carries no handshake, so the device
    # cannot tell one connected application from another by any means -- not weakly, not at all --
    # and the app pin does not exist here. What replaces it is what v1 has always used instead of
    # identity: the user, per operation, on the device's own screen. Every step below that shows a
    # screen is therefore unchanged; only this one and 1b have nothing to assert.
    echo "0. no pairing on a v1 wallet channel -- there is no host identity to keep"
fi

echo "1. queue a change"
check "queued" "queued: true" \
    "$(timeout 150 $CLI --method=ward_add --queue --appid="$APPID" --ident="$IDENT" --value="$VALUE" 2>&1)"

if [ "$WALLET" = thp ]; then
echo "1b. a DIFFERENT app is refused, now that this one holds the role"
# THE PIN, SEEN FROM THE OUTSIDE, and it needs step 1 to have happened first: the role is granted on
# the first WARD request, so before that a credential-less caller would simply be granted it. Run
# without --autoconnect the CLI has no credential to take a static key from and generates a fresh
# one, which is exactly what another application looks like to the device.
#
# REFUSED, NOT ASKED. If the device offered a takeover screen here, any host could summon it by
# asking -- so what is asserted is a failure naming the role, and no queued change appearing behind
# our back.
OTHER="$(timeout 150 yarn workspace @trezor/connect-cli cli --udp --debuglink --pairing=skip --method=ward_display --queue --appid="$APPID" --ident="$IDENT" 2>&1)"
check "the other app was refused by name" "another application holds the WARD app role" "$OTHER"
check_not "and it read nothing" "displayed: true" "$OTHER"
else
    # SKIPPED RATHER THAN INVERTED. There is no second app to be, because there is no first: the
    # device pins nobody on v1, so a caller with a fresh key is not "another application" but the
    # same anonymous one. Asserting the opposite here would pin behaviour this build does not have.
    echo "1b. no app pin on a v1 wallet channel -- every caller is equally anonymous"
fi

echo "2. back it up into a variable"
# --target prints `BLOB=0x...` on stdout, which is exactly what makes it capturable -- but the CLI
# logs to stdout too, so the assignment is grepped out before eval rather than eval'ing the lot.
eval "$(timeout 150 $CLI --method=ward_backup --queue --appid="$APPID" --ident="$IDENT" --target=BLOB 2>/dev/null | grep -E '^BLOB=0x[0-9a-f]+$')"
check "blob captured" "^0x[0-9a-f]{40,}$" "${BLOB:-}"

echo "3. a lowercased spelling must NOT find it"
check "case is significant" "missing: true" \
    "$(timeout 150 $CLI --method=ward_backup --queue --appid="${APPID,,}" --ident="${IDENT,,}" 2>&1)"

echo "4. discard it"
check "discarded" "discarded: true" \
    "$(timeout 150 $CLI --method=ward_delete --queue --appid="$APPID" --ident="$IDENT" 2>&1)"

echo "5. and it is really gone"
check "gone" "missing: true" \
    "$(timeout 150 $CLI --method=ward_backup --queue --appid="$APPID" --ident="$IDENT" 2>&1)"

echo "6. discarding nothing is an answer, not an error"
check "missing reported" "missing: true" \
    "$(timeout 150 $CLI --method=ward_delete --queue --appid="$APPID" --ident="$IDENT" 2>&1)"

echo "7. restore it from the backup alone"
check "restored" "restored: true" \
    "$(timeout 150 $CLI --method=ward_restore --queue --entry="${BLOB:-none}" 2>&1)"

echo "8. it is queued again, and still backupable"
check "back" "^AGAIN=0x[0-9a-f]{40,}$" \
    "$(timeout 150 $CLI --method=ward_backup --queue --appid="$APPID" --ident="$IDENT" --target=AGAIN 2>/dev/null | grep -E '^AGAIN=')"

echo "9. a tampered blob is refused by the DEVICE, not by us"
# One flipped byte at the end -- inside the MAC itself, so the device recomputes and disagrees.
TAMPERED="${BLOB:-0x00}"
TAMPERED="${TAMPERED%??}ff"
check "tamper refused" "not authenticated by this wallet" \
    "$(timeout 150 $CLI --method=ward_restore --queue --entry="$TAMPERED" 2>&1)"

echo "10. a malformed blob is refused by US, before the device is bothered"
check "garbage refused" "not a ward_backup blob" \
    "$(timeout 150 $CLI --method=ward_restore --queue --entry=0xdeadbeef 2>&1)"

echo "11. the compact form: a hash of the identity instead of the identity"
# The device keeps ~47 bytes less per record and gives up being able to say whose the record is. The
# property worth checking from out here is that NOTHING ELSE CHANGES: it reads, it backs up, and the
# blob it backs up to is byte-for-byte what the full form produces -- the identity in it comes from
# the request either way, and the MAC covers the same fields.
check "queued compactly" "queued: true" \
    "$(timeout 150 $CLI --method=ward_add --queue --compact --appid="$APPID" --ident=Compact1 --value=compact_secret 2>&1)"

eval "$(timeout 150 $CLI --method=ward_backup --queue --appid="$APPID" --ident=Compact1 --target=CBLOB 2>/dev/null | grep -E '^CBLOB=0x[0-9a-f]+$')"
check "a compact record still backs up" "^0x[0-9a-f]{40,}$" "${CBLOB:-}"

echo "12. the same entry stored FULL backs up to the same bytes"
check "queued fully" "queued: true" \
    "$(timeout 150 $CLI --method=ward_add --queue --appid="$APPID" --ident=Compact1 --value=compact_secret 2>&1)"
eval "$(timeout 150 $CLI --method=ward_backup --queue --appid="$APPID" --ident=Compact1 --target=FBLOB 2>/dev/null | grep -E '^FBLOB=0x[0-9a-f]+$')"
check "the blob does not reveal which form the record was in" "^${CBLOB:-x}$" "${FBLOB:-y}"

echo "13. restoring compactly, from the blob alone"
check "restored" "restored: true" \
    "$(timeout 150 $CLI --method=ward_restore --queue --compact --entry="${CBLOB:-none}" 2>&1)"
check "and it reads back" "^0x[0-9a-f]{40,}$" \
    "$(timeout 150 $CLI --method=ward_backup --queue --appid="$APPID" --ident=Compact1 --target=AFTER 2>/dev/null | grep -oE '0x[0-9a-f]+')"

echo "14. a compact record is discarded like any other"
check "discarded" "discarded: true" \
    "$(timeout 150 $CLI --method=ward_delete --queue --appid="$APPID" --ident=Compact1 2>&1)"
check "gone" "missing: true" \
    "$(timeout 150 $CLI --method=ward_backup --queue --appid="$APPID" --ident=Compact1 2>&1)"

# ---------------------------------------------------------------------------------------------
# ward_display: the same store, read for a PERSON rather than for a backup.
#
# WHY IT IS HERE AND NOT IN A FILE OF ITS OWN. Display and backup are the same wire request --
# WardQueueGetEntry -- and differ only in what the host does with the ack, so the way to show that
# the display is honest is to run it against the queue this script has already been moving around:
# it must say "pending" for a change nobody has published, "missing" the moment that change is
# discarded, and the same value again once the backup is restored. Read on its own it could show
# a stale value and nothing would notice.
#
# The device screen is confirmed over debuglink like every other step; --debuglink resolves it.
DIDENT="Display1"
DVALUE="display_secret"

echo "15. display what the device holds for a queued change"
check "queued" "queued: true" \
    "$(timeout 150 $CLI --method=ward_add --queue --appid="$APPID" --ident="$DIDENT" --value="$DVALUE" 2>&1)"
DSHOWN="$(timeout 150 $CLI --method=ward_display --queue --appid="$APPID" --ident="$DIDENT" 2>&1)"
check "displayed" "displayed: true" "$DSHOWN"
check "the value it shows is the value that was queued" "value: '$DVALUE'" "$DSHOWN"
# The distinction the device makes on screen, reported rather than flattened: this is what THIS
# device believes and no host has taken, not something WARD holds.
check "reported as still pending" "pending: true" "$DSHOWN"

echo "16. a display is not an export"
# The ack carries the restore MAC -- the request is the same one ward_backup makes -- and the whole
# point of the separate command is that it does not hand it back. Asserted rather than assumed,
# because the day it starts printing one, every look at an entry silently becomes an export.
check_not "no MAC" "mac:" "$DSHOWN"
check_not "no restorable blob" "0x[0-9a-f]{40,}" "$DSHOWN"

echo "17. back the displayed change up, discard it, and the display says so"
eval "$(timeout 150 $CLI --method=ward_backup --queue --appid="$APPID" --ident="$DIDENT" --target=DBLOB 2>/dev/null | grep -E '^DBLOB=0x[0-9a-f]+$')"
check "blob captured" "^0x[0-9a-f]{40,}$" "${DBLOB:-}"
check "discarded" "discarded: true" \
    "$(timeout 150 $CLI --method=ward_delete --queue --appid="$APPID" --ident="$DIDENT" 2>&1)"
check "nothing left to display" "missing: true" \
    "$(timeout 150 $CLI --method=ward_display --queue --appid="$APPID" --ident="$DIDENT" 2>&1)"

echo "18. restore it, and the SAME value is on screen again"
# What the round trip is actually for. Step 8 proved the restored change can be backed up again,
# which is a statement about bytes; this is the statement about the value -- the device shows the
# user what it showed before, from a blob and a MAC alone.
check "restored" "restored: true" \
    "$(timeout 150 $CLI --method=ward_restore --queue --entry="${DBLOB:-none}" 2>&1)"
DAGAIN="$(timeout 150 $CLI --method=ward_display --queue --appid="$APPID" --ident="$DIDENT" 2>&1)"
check "the value survived the round trip" "value: '$DVALUE'" "$DAGAIN"
check "and it is pending again" "pending: true" "$DAGAIN"

echo "19. without --queue it refuses instead of quietly reading the local copy"
# The security property `apps.ward.get_entry` is built around, seen from the host: an ONLINE read
# is pulled from the host and checked against a synced session, and there is no path by which
# failing to have one turns into "here is the device's copy". The CLI says which read it cannot do.
check "online read refused" "not wired yet" \
    "$(timeout 150 $CLI --method=ward_display --appid="$APPID" --ident="$DIDENT" 2>&1)"

echo "20. tidy up after the display arc"
check "discarded" "discarded: true" \
    "$(timeout 150 $CLI --method=ward_delete --queue --appid="$APPID" --ident="$DIDENT" 2>&1)"

echo
if [ "$failures" -eq 0 ]; then
    echo "ward queue e2e ($WALLET wallet): all checks passed"
else
    echo "ward queue e2e ($WALLET wallet): $failures check(s) FAILED"
fi
exit "$failures"
