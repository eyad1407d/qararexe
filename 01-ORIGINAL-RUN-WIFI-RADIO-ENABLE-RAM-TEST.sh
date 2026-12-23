#!/bin/sh
# Be Mesh ERO1 FIX7 - volatile calibrated 2.4 GHz WPA2 AP test.
# Only wl1 is touched. No modules, reboot, CFE, NAND, MTD, UBI or persistent NVRAM.
set -u
BASE=/tmp/ero1-wifi-radio-enable-ram-test-20261221
LOG=/tmp/ERO1-FIX7-WIFI-RADIO-ENABLE-RESULT-20261221.txt
RUN="$BASE/run-oem.sh"
CAL="$BASE/calibration/ERO1-FACTORY-RADIO-CALIBRATION-RAM-ONLY.txt"
TEST_SSID=ERO1-RAM-TEST-2G
TEST_PSK='ERO1-RAM-TEST-2026!'
GUARD="$BASE/lib/libnvram-commit-guard.so"

: >"$LOG"
exec >>"$LOG" 2>&1
section() { echo; echo "===== $* ====="; }
run_oem() { "$RUN" "$@" 2>&1; }

section 'PRECHECK / RAM-ONLY GUARANTEES'
date 2>/dev/null || true
uname -a
[ "$(id -u 2>/dev/null || echo 1)" = 0 ] || { echo 'FAIL_ROOT_REQUIRED'; exit 10; }
[ -d "$BASE" ] && [ "${BASE#/tmp/}" != "$BASE" ] || { echo 'FAIL_PAYLOAD_NOT_IN_TMP'; exit 11; }
[ -s "$CAL" ] && [ -s "$GUARD" ] || { echo 'FAIL_CALIBRATION_OR_GUARD_MISSING'; exit 12; }
CAL_SHA=$(sha256sum "$CAL" | awk '{print $1}')
[ "$CAL_SHA" = '8e7c8bcd85fd254f843280205dd5da771278757414120a933f86e1012df1c425' ] || { echo 'FAIL_CALIBRATION_SHA'; exit 13; }
[ "$(wc -c < "$CAL" | tr -d ' ')" = 10646 ] || { echo 'FAIL_CALIBRATION_SIZE'; exit 14; }
[ "$(wc -l < "$CAL" | tr -d ' ')" = 405 ] || { echo 'FAIL_CALIBRATION_LINES'; exit 15; }
if grep -qi 'macaddr' "$CAL"; then echo 'FAIL_MAC_ENTRY_FOUND_IN_CALIBRATION'; exit 16; fi
echo "CALIBRATION_SHA256=$CAL_SHA"
echo 'CALIBRATION_HAS_MAC_ENTRIES=NO'
echo 'PERSISTENT_NVRAM_GUARD=ARM_SHARED_OBJECT_LOADED_BY_RUNNER'
echo 'TARGET_RADIO=wl1 ONLY'
for m in wlcsm dhd wl wlemf wfd; do grep -q "^$m " /proc/modules 2>/dev/null && echo "$m=LOADED" || { echo "$m=NOT_LOADED"; exit 17; }; done
[ -d /sys/class/net/wl1 ] || { echo 'FAIL_WL1_MISSING'; exit 18; }
MAC_BEFORE=$(cat /sys/class/net/wl1/address)
echo "WL1_MAC_BEFORE=$MAC_BEFORE"

section 'ERO1 BOARD IDENTITY CHECK'
BT=$(run_oem nvram get boardtype | tr -d '\r')
BN=$(run_oem nvram get boardnum | tr -d '\r')
BR=$(run_oem nvram get boardrev | tr -d '\r')
echo "BOARDTYPE_BEFORE=$BT"
echo "BOARDNUM_BEFORE=$BN"
echo "BOARDREV_BEFORE=$BR"
[ "$BT" = '0x07e9' ] && [ "$BN" = '1105' ] && [ "$BR" = '0x1206' ] || { echo 'FAIL_ERO1_BOARD_IDENTITY'; exit 19; }
REV=$(run_oem wlctl -i wl1 revinfo)
printf '%s\n' "$REV"
printf '%s\n' "$REV" | grep -qi 'deviceid 0x43c7' || { echo 'FAIL_WL1_NOT_MATCHING_ERO1_RADIO'; exit 20; }
printf '%s\n' "$REV" | grep -qi 'boardid 0x7e9' || { echo 'FAIL_WL1_BOARDID_MISMATCH'; exit 21; }
echo 'ERO1_WL1_IDENTITY=PASS'

section 'APPLY ORIGINAL OEM KERNEL NVRAM CALIBRATION IN VOLATILE MEMORY'
echo 'Executing OEM hndnvram.sh equivalent: nvram kernelset <verified 405-entry file>'
run_oem nvram kernelset "$CAL"
KERNELSET_RC=$?
echo "KERNELSET_COMMAND_EXIT=$KERNELSET_RC"
[ "$KERNELSET_RC" -eq 0 ] || { echo 'FAIL_KERNELSET_COMMAND'; exit 22; }
for key in boardtype boardnum boardrev sb/1/devid sb/1/pa2ga0 0:devid 0:boardtype; do
  value=$(run_oem nvram get "$key" | tr -d '\r')
  [ -n "$value" ] || { echo "FAIL_KERNELSET_VALUE_EMPTY=$key"; exit 23; }
  case "$key" in
    boardtype) [ "$value" = '0x07e9' ] || { echo 'FAIL_KERNELSET_BOARDTYPE'; exit 24; } ;;
    boardnum) [ "$value" = '1105' ] || { echo 'FAIL_KERNELSET_BOARDNUM'; exit 25; } ;;
    boardrev) [ "$value" = '0x1206' ] || { echo 'FAIL_KERNELSET_BOARDREV'; exit 26; } ;;
    sb/1/devid)
      # NVRAM reports the valid value as 0x43C7 (lowercase x).
      # Normalize hexadecimal A-F only; do not uppercase the x prefix.
      value_norm=$(printf '%s' "$value" | tr 'A-F' 'a-f')
      [ "$value_norm" = '0x43c7' ] || { echo "FAIL_KERNELSET_SB1_DEVID=$value"; exit 27; }
      echo "SB1_DEVID_MATCH=$value_norm"
      ;;
  esac
  case "$key" in sb/1/pa2ga0) echo 'SB1_PA_CALIBRATION=POPULATED' ;; 0:devid) echo "DHD_PROFILE_DEVICE_ID=$value" ;; 0:boardtype) echo "DHD_PROFILE_BOARDTYPE=$value" ;; esac
done
echo 'FACTORY_CALIBRATION_RUNTIME_LOAD=PASS'
MAC_AFTER_KERNELSET=$(cat /sys/class/net/wl1/address)
[ "$MAC_AFTER_KERNELSET" = "$MAC_BEFORE" ] || { echo 'FAIL_WL1_MAC_CHANGED_BY_KERNELSET'; exit 28; }
echo 'WL1_MAC_PRESERVED_AFTER_KERNELSET=PASS'
# The 405-entry calibration subset intentionally excludes radio MAC entries
# and the two regulatory selectors. Restore only the exact wl1 factory selectors.
run_oem nvram set 'sb/1/ccode=US' || { echo 'FAIL_SET_FACTORY_COUNTRY_CODE'; exit 29; }
run_oem nvram set 'sb/1/regrev=0' || { echo 'FAIL_SET_FACTORY_REGREV'; exit 29; }
CCODE=$(run_oem nvram get sb/1/ccode | tr -d '\r')
REGREV=$(run_oem nvram get sb/1/regrev | tr -d '\r')
[ "$CCODE" = 'US' ] && [ "$REGREV" = '0' ] || { echo 'FAIL_FACTORY_REGULATORY_PROFILE'; exit 29; }
echo 'WL1_FACTORY_REGULATORY_PROFILE=US/0 (from original factory kernel_nvram.setting)'

section 'CREATE TEMPORARY WPA2 TEST PROFILE IN RAM ONLY'
run_oem nvram set 'wl1_bss_enabled=1' || exit 30
run_oem nvram set "wl1_ssid=$TEST_SSID" || exit 30
run_oem nvram set 'wl1_wsec=4' || exit 30
run_oem nvram set 'wl1_wpa_auth=0x80' || exit 30
run_oem nvram set 'wl1_akm=psk2' || exit 30
run_oem nvram set "wl1_wpa_psk=$TEST_PSK" || exit 30
run_oem nvram set 'wl1_crypto=aes' || exit 30
run_oem nvram set 'wl1_auth=0' || exit 30
run_oem nvram set 'wl1_channel=6' || exit 30
run_oem nvram set 'wl1_radio=1' || exit 30
run_oem nvram set 'wl1_mode=ap' || exit 30
run_oem nvram set 'wl1_closed=0' || exit 30
run_oem nvram set 'wl1_ap=1' || exit 30
run_oem nvram set 'wl1_infra=1' || exit 30
run_oem nvram set 'wl1_ifname=wl1' || exit 30
run_oem nvram set 'wl1_wme=on' || exit 30
BSS=$(run_oem nvram get wl1_bss_enabled | tr -d '\r')
SSID=$(run_oem nvram get wl1_ssid | tr -d '\r')
WSEC=$(run_oem nvram get wl1_wsec | tr -d '\r')
WPA=$(run_oem nvram get wl1_wpa_auth | tr -d '\r')
AKM=$(run_oem nvram get wl1_akm | tr -d '\r')
PSK=$(run_oem nvram get wl1_wpa_psk | tr -d '\r')
[ "$BSS" = 1 ] && [ "$SSID" = "$TEST_SSID" ] && [ "$WSEC" = 4 ] && [ "$WPA" = '0x80' ] && [ "$AKM" = 'psk2' ] && [ "${#PSK}" -ge 8 ] && [ "$PSK" = "$TEST_PSK" ] || { echo 'FAIL_TEMPORARY_WPA2_PROFILE_VALIDATION'; exit 31; }
unset PSK
printf 'TEMP_SSID=%s\nTEMP_SECURITY=WPA2-PSK-AES\nTEMP_PSK_PRESENT=YES (value not written to report)\n' "$TEST_SSID"

section 'ENABLE WL1 WITH COMMIT GUARD ACTIVE'
echo 'The wlconf call runs with NVRAM commit/save/restart interposers active.'
run_oem wlconf wl1 up
WLCONF_RC=$?
echo "WLCONF_UP_EXIT=$WLCONF_RC"
[ "$WLCONF_RC" -eq 0 ] || { echo 'FAIL_WLCONF_UP'; exit 32; }
run_oem wlctl -i wl1 radio on
RADIO_ON_RC=$?
echo "WL1_RADIO_ON_EXIT=$RADIO_ON_RC"
run_oem wlctl -i wl1 up
WLCTL_UP_RC=$?
echo "WL1_WLCTL_UP_EXIT=$WLCTL_UP_RC"
ifconfig wl1 up 2>&1
IFCONFIG_UP_RC=$?
echo "WL1_IFCONFIG_UP_EXIT=$IFCONFIG_UP_RC"

section 'REGISTER WL1 WITH OEM EAPD (VOLATILE NVRAM ONLY)'
# OEM eapd auto-discovery reads lan_ifname/lan_ifnames. This test has no
# configured LAN bridge, so map the isolated test radio to itself. The
# values exist only in the running NVRAM store; commit/save APIs stay blocked.
OLD_LAN_IFNAME=$(run_oem nvram get lan_ifname | tr -d '\r')
OLD_LAN_IFNAMES=$(run_oem nvram get lan_ifnames | tr -d '\r')
LAN_MAP_SET=0
KEEP_LAN_MAP=0
restore_eapd_lan_map() {
  if [ "$LAN_MAP_SET" = 1 ] && [ "$KEEP_LAN_MAP" != 1 ]; then
    run_oem nvram set "lan_ifname=$OLD_LAN_IFNAME" >/dev/null 2>&1 || true
    run_oem nvram set "lan_ifnames=$OLD_LAN_IFNAMES" >/dev/null 2>&1 || true
    echo 'EAPD_LAN_MAP_RESTORED=YES (RAM only; original values restored)'
  fi
}
trap restore_eapd_lan_map EXIT
run_oem nvram set 'lan_ifname=wl1' || { echo 'FAIL_SET_EAPD_LAN_IFNAME'; exit 33; }
LAN_MAP_SET=1
run_oem nvram set 'lan_ifnames=wl1' || { echo 'FAIL_SET_EAPD_LAN_IFNAMES'; exit 33; }
LAN_IFNAME_NOW=$(run_oem nvram get lan_ifname | tr -d '\r')
LAN_IFNAMES_NOW=$(run_oem nvram get lan_ifnames | tr -d '\r')
[ "$LAN_IFNAME_NOW" = 'wl1' ] && [ "$LAN_IFNAMES_NOW" = 'wl1' ] || { echo 'FAIL_EAPD_LAN_MAP'; exit 34; }
echo 'EAPD_LAN_IFNAME=wl1'
echo 'EAPD_LAN_IFNAMES=wl1'
echo 'EAPD_LAN_MAP_VOLATILE=PASS'

section 'START OEM WPA AUTHENTICATION SERVICES (EXACT OEM CLI / RAM FOREGROUND)'
# Ignore hangup before starting RAM test daemons so they remain available
# for the phone association test after the SSH command returns.
trap '' HUP
# A stale PID must never be mistaken for the requested daemon. Check that the
# live /proc command line points at the exact staged OEM executable.
proc_is_oem() {
  _pid="$1"; _name="$2"
  [ -r "/proc/$_pid/cmdline" ] || return 1
  # kill -0 also succeeds for zombies; reject Z/X so a dead NAS process
  # cannot be reported as a live WPA authenticator.
  _state=$(sed 's/^.*) //' "/proc/$_pid/stat" 2>/dev/null | awk '{print $1}')
  [ -n "$_state" ] && [ "$_state" != Z ] && [ "$_state" != X ] || return 1
  tr '\000' ' ' <"/proc/$_pid/cmdline" 2>/dev/null | grep -Fq "$BASE/bin/$_name"
}
start_oem_background() {
  # The SSH test session remains active while these jobs run; no nohup/setsid
  # utility is required. exec preserves the background PID for /proc checks.
  cd /
  exec "$RUN" "$@"
}

EAPD_LOG=/tmp/ERO1-RAM-WL1-EAPD.log
NAS_LOG=/tmp/ERO1-RAM-WL1-NAS.log
EAPD_PIDFILE=/tmp/ERO1-RAM-WL1-EAPD.launch.pid
NAS_PIDFILE=/tmp/ERO1-RAM-WL1-NAS.launch.pid

# Remove only daemons launched from this exact temporary payload. This avoids
# mistaking leftovers from a previous failed test for healthy WPA services.
stop_prior_test_daemon() {
  _name="$1"
  for _cmd in /proc/[0-9]*/cmdline; do
    [ -r "$_cmd" ] || continue
    _pid=${_cmd#/proc/}; _pid=${_pid%/cmdline}
    if tr '\000' ' ' <"$_cmd" 2>/dev/null | grep -Fq "$BASE/bin/$_name"; then
      kill "$_pid" 2>/dev/null || true
    fi
  done
}
stop_prior_test_daemon eapd
stop_prior_test_daemon nas
sleep 1
rm -f "$EAPD_PIDFILE" "$NAS_PIDFILE" "$EAPD_LOG" "$NAS_LOG"

# This OEM EAPD CLI requires an application selector followed by one or
# more wireless interface names: -nas wl1. The previous -nas-only call had
# no interface to register, so EAPD created no sockets and exited.
# The RAM-only interposer keeps daemon() in the runner-owned background job;
# the explicit wl1 argument registers the correct Broadcom interface.
EAPD_RUNNING=NO
if [ -s "$EAPD_PIDFILE" ]; then
  OLD_EAPD=$(cat "$EAPD_PIDFILE" 2>/dev/null | tr -cd '0-9')
  if [ -n "$OLD_EAPD" ] && kill -0 "$OLD_EAPD" 2>/dev/null && proc_is_oem "$OLD_EAPD" eapd; then EAPD_RUNNING=YES; fi
fi
if [ "$EAPD_RUNNING" = NO ]; then
  rm -f "$EAPD_LOG" "$EAPD_PIDFILE"
  start_oem_background eapd -nas wl1 >"$EAPD_LOG" 2>&1 </dev/null &
  EAPD_LAUNCH_PID=$!
  echo "$EAPD_LAUNCH_PID" >"$EAPD_PIDFILE"
  echo "EAPD_LAUNCH_PID=$EAPD_LAUNCH_PID"
fi
EAPD_TRY=0
EAPD_PROCESS_FOUND=NO
WL1_IFINDEX=$(cat /sys/class/net/wl1/ifindex 2>/dev/null || echo 0)
WL1_PACKET_BEFORE=$(awk -v ix="$WL1_IFINDEX" 'NR>1 && $5==ix {n++} END {print n+0}' /proc/net/packet 2>/dev/null)
[ -n "$WL1_PACKET_BEFORE" ] || WL1_PACKET_BEFORE=0
WL1_PACKET_SOCKETS=0
while [ "$EAPD_TRY" -lt 10 ]; do
  EAPD_PID=$(cat "$EAPD_PIDFILE" 2>/dev/null | tr -cd '0-9')
  if [ -n "$EAPD_PID" ] && kill -0 "$EAPD_PID" 2>/dev/null && proc_is_oem "$EAPD_PID" eapd; then
    EAPD_PROCESS_FOUND=YES
  fi
  WL1_PACKET_SOCKETS=$(awk -v ix="$WL1_IFINDEX" 'NR>1 && $5==ix {n++} END {print n+0}' /proc/net/packet 2>/dev/null)
  [ -n "$WL1_PACKET_SOCKETS" ] || WL1_PACKET_SOCKETS=0
  WL1_PACKET_ADDED=$((WL1_PACKET_SOCKETS - WL1_PACKET_BEFORE))
  if [ "$EAPD_PROCESS_FOUND" = YES ] && [ "$WL1_PACKET_ADDED" -ge 1 ]; then EAPD_RUNNING=YES; break; fi
  EAPD_TRY=$((EAPD_TRY + 1))
  sleep 1
done
if [ "$EAPD_RUNNING" != YES ]; then
  EAPD_EXIT=STILL_RUNNING_WITHOUT_SOCKET
  if [ -n "${EAPD_LAUNCH_PID:-}" ] && ! kill -0 "$EAPD_LAUNCH_PID" 2>/dev/null; then
    wait "$EAPD_LAUNCH_PID" 2>/dev/null
    EAPD_EXIT=$?
  fi
  echo "EAPD_EXIT=$EAPD_EXIT"
fi
echo "WL1_IFINDEX=$WL1_IFINDEX"
echo "WL1_PACKET_SOCKETS_BEFORE_EAPD=$WL1_PACKET_BEFORE"
echo "EAPD_WL1_PACKET_SOCKETS=$WL1_PACKET_SOCKETS"
echo "EAPD_WL1_PACKET_SOCKETS_ADDED=$WL1_PACKET_ADDED"
if [ -s "$EAPD_LOG" ] && grep -Eqi 'There is no any sockets|shutdown|failed|fail|error' "$EAPD_LOG"; then
  echo 'EAPD_LOG_FATAL=YES'
  EAPD_RUNNING=NO
fi
if [ "$WL1_PACKET_ADDED" -lt 1 ]; then
  echo 'EAPD_DRIVER_SOCKET=NOT_CONFIRMED'
  EAPD_RUNNING=NO
else
  echo 'EAPD_DRIVER_SOCKET=PASS'
fi
echo "EAPD_PROCESS=$EAPD_RUNNING"

# Static inspection of this exact NAS ELF confirmed that -P is NOT in its
# getopt table. The -F option sets its foreground flag, skipping daemon().
# Use the vendor-supported arguments and let this runner own the background
# PID; no PID-file option is passed to NAS.
NAS_RUNNING=NO
if [ -s "$NAS_PIDFILE" ]; then
  OLD_NAS=$(cat "$NAS_PIDFILE" 2>/dev/null | tr -cd '0-9')
  if [ -n "$OLD_NAS" ] && kill -0 "$OLD_NAS" 2>/dev/null && proc_is_oem "$OLD_NAS" nas; then NAS_RUNNING=YES; fi
fi
if [ "$NAS_RUNNING" = NO ] && [ "$EAPD_RUNNING" = YES ] && [ "$WL1_PACKET_SOCKETS" -ge 1 ]; then
  rm -f "$NAS_LOG" "$NAS_PIDFILE"
  start_oem_background nas -F -i wl1 -A -m 128 -w 4 -s "$TEST_SSID" -g 3600 -k "$TEST_PSK" >"$NAS_LOG" 2>&1 </dev/null &
  NAS_LAUNCH_PID=$!
  echo "$NAS_LAUNCH_PID" >"$NAS_PIDFILE"
  echo "NAS_LAUNCH_PID=$NAS_LAUNCH_PID"
fi
NAS_TRY=0
NAS_STABLE=0
NAS_PROCESS_FOUND=NO
NAS_SOCKET_FDS=0
NAS_EAPD_UDP_SOCKET=NO
while [ "$NAS_TRY" -lt 10 ]; do
  NAS_PID=$(cat "$NAS_PIDFILE" 2>/dev/null | tr -cd '0-9')
  if [ -n "$NAS_PID" ] && kill -0 "$NAS_PID" 2>/dev/null && proc_is_oem "$NAS_PID" nas; then
    NAS_PROCESS_FOUND=YES
    # The OEM NAS daemon uses a loopback UDP socket to communicate with EAPD;
    # it does not have to add another PF_PACKET socket on wl1. Verify its own
    # live socket descriptors instead of incorrectly expecting EAPD's raw
    # driver socket count to increase a second time.
    NAS_SOCKET_FDS=$(ls -l "/proc/$NAS_PID/fd" 2>/dev/null | grep -c 'socket:\[' || true)
    [ -n "$NAS_SOCKET_FDS" ] || NAS_SOCKET_FDS=0
    NAS_SOCKET_INODES=$(ls -l "/proc/$NAS_PID/fd" 2>/dev/null | sed -n 's/.*socket:\[\([0-9][0-9]*\)\].*/\1/p')
    NAS_EAPD_UDP_SOCKET=NO
    # NAS source opens a PF_INET/SOCK_DGRAM socket bound to 127.0.0.1 for
    # EAPD. Match this PID's socket inode to the loopback UDP table so we do
    # not mistake an unrelated socket descriptor for the EAPD connection.
    for _inode in $NAS_SOCKET_INODES; do
      if awk -v ino="$_inode" 'NR > 1 && $2 ~ /^0100007F:/ && $10 == ino { found = 1 } END { exit(found ? 0 : 1) }' /proc/net/udp 2>/dev/null; then
        NAS_EAPD_UDP_SOCKET=YES
        break
      fi
    done
    if [ -s "$NAS_LOG" ] && grep -Eqi 'invalid option|Command line parsing error|error parsing options|Unable to initialize NAS|Quitting|There is no any sockets in the fd set|shutdown' "$NAS_LOG"; then
      echo 'NAS_LOG_FATAL=YES'
      NAS_RUNNING=NO
      break
    fi
    if [ "$NAS_EAPD_UDP_SOCKET" = YES ]; then
      NAS_STABLE=$((NAS_STABLE + 1))
      if [ "$NAS_STABLE" -ge 3 ]; then NAS_RUNNING=YES; break; fi
    else
      NAS_STABLE=0
    fi
  else
    NAS_STABLE=0
  fi
  NAS_TRY=$((NAS_TRY + 1))
  sleep 1
done
if [ "$NAS_RUNNING" != YES ]; then
  NAS_EXIT=STILL_RUNNING_WITHOUT_EAPD_SOCKET
  if [ -n "${NAS_LAUNCH_PID:-}" ] && ! kill -0 "$NAS_LAUNCH_PID" 2>/dev/null; then
    wait "$NAS_LAUNCH_PID" 2>/dev/null
    NAS_EXIT=$?
  fi
  echo "NAS_EXIT=$NAS_EXIT"
  if [ -s "$NAS_LOG" ] && grep -Eqi 'invalid option|Command line parsing error|error parsing options|Unable to initialize NAS|Quitting|There is no any sockets in the fd set|shutdown' "$NAS_LOG"; then
    echo 'NAS_LOG_FATAL=YES'
  fi
fi
echo "NAS_SOCKET_FDS=$NAS_SOCKET_FDS"
echo "NAS_EAPD_UDP_SOCKET=$NAS_EAPD_UDP_SOCKET"
if [ "$NAS_EAPD_UDP_SOCKET" = YES ]; then echo 'NAS_EAPD_UDP_SOCKET_CHECK=PASS'; else echo 'NAS_EAPD_UDP_SOCKET_CHECK=NOT_CONFIRMED'; fi
echo "NAS_PROCESS=$NAS_RUNNING"

# wlconf intentionally leaves WPA AP BSS for NAS to activate. Only after both
# exact OEM daemons are still alive do we request AP mode and BSS-up on wl1.
if [ "$EAPD_RUNNING" = YES ] && [ "$NAS_RUNNING" = YES ]; then
  run_oem wlctl -i wl1 ap 1
  WL1_AP_MODE_RC=$?
  echo "WL1_AP_MODE_EXIT=$WL1_AP_MODE_RC"
  run_oem wlctl -i wl1 bss up
  WL1_BSS_UP_RC=$?
  echo "WL1_BSS_UP_COMMAND_EXIT=$WL1_BSS_UP_RC"
else
  echo 'WL1_BSS_UP_SKIPPED_AUTH_DAEMONS_NOT_READY'
fi
sleep 2

section 'FINAL WL1 STATUS'
run_oem wlctl -i wl1 revinfo
WL1_STATUS=$(run_oem wlctl -i wl1 status)
printf '%s\n' "$WL1_STATUS"
WL1_ISUP=$(run_oem wlctl -i wl1 isup)
echo "WL1_ISUP_VALUE=$WL1_ISUP"
WL1_RADIO=$(run_oem wlctl -i wl1 radio)
echo "WL1_RADIO_VALUE=$WL1_RADIO"
WL1_AP_VALUE=$(run_oem wlctl -i wl1 ap | tr -d '\r')
echo "WL1_AP_VALUE=$WL1_AP_VALUE"
WL1_BSS=$(run_oem wlctl -i wl1 bss)
echo "WL1_BSS_VALUE=$WL1_BSS"
WL1_BSSID=$(printf '%s\n' "$WL1_STATUS" | sed -n 's/^BSSID: *\([^ ]*\).*/\1/p' | head -1)
echo "WL1_BSSID=$WL1_BSSID"
run_oem wlctl -i wl1 channel
run_oem wlctl -i wl1 chanspec
run_oem wlctl -i wl1 ssid
ifconfig wl1 2>&1
cat /sys/class/net/wl1/operstate 2>/dev/null | sed 's/^/WL1_OPERSTATE=/' || true
MAC_AFTER=$(cat /sys/class/net/wl1/address)
echo "WL1_MAC_AFTER=$MAC_AFTER"
[ "$MAC_AFTER" = "$MAC_BEFORE" ] && echo 'WL1_MAC_PRESERVED=PASS' || echo 'WL1_MAC_PRESERVED=FAIL'

section 'LAN BRIDGE (VOLATILE ATTACH ONLY IF KNOWN BRIDGE EXISTS)'
if [ -d /sys/class/net/br-lan/bridge ]; then
  ip link set dev wl1 master br-lan 2>&1
  echo "BRIDGE_ATTACH_RC=$? BRIDGE=br-lan"
elif [ -d /sys/class/net/br0/bridge ]; then
  ip link set dev wl1 master br0 2>&1
  echo "BRIDGE_ATTACH_RC=$? BRIDGE=br0"
else
  echo 'BRIDGE_ATTACH=SKIPPED_NO_KNOWN_LAN_BRIDGE'
fi

section 'SAFETY RESULT'
if grep -h -q 'RAM_GUARD_BLOCKED' "$LOG" "$EAPD_LOG" "$NAS_LOG" 2>/dev/null; then echo 'NVRAM_COMMIT_ATTEMPTS=BLOCKED_BY_INTERPOSER'; else echo 'NVRAM_COMMIT_ATTEMPTS=NONE_OBSERVED'; fi
echo 'PERSISTENT_NVRAM_COMMIT=BLOCKED'
echo 'NAND_MTD_UBI_OPERATIONS=NONE'
echo 'MODULE_LOAD_UNLOAD=NONE'
echo 'REBOOT_OR_CFE=NONE'
echo 'MAC_REWRITES=NONE'
echo 'CALIBRATION_SOURCE=VERIFIED_FACTORY_405_ENTRY_TABLE'
echo 'RADIO_TOUCHED=wl1_ONLY'
if [ "$WL1_ISUP" = 1 ] && [ "$RADIO_ON_RC" -eq 0 ] && [ "$WLCTL_UP_RC" -eq 0 ]; then
  echo 'WL1_DRIVER_UP=PASS'
else
  echo 'WL1_DRIVER_UP=NOT_CONFIRMED'
fi
echo "WPA2_EAPD_PROCESS=$EAPD_RUNNING"
echo "WPA2_NAS_PROCESS=$NAS_RUNNING"
[ -f /tmp/ERO1-RAM-WL1-EAPD.log ] && { echo 'EAPD_LOG_TAIL:'; tail -25 /tmp/ERO1-RAM-WL1-EAPD.log; }
[ -f /tmp/ERO1-RAM-WL1-NAS.log ] && { echo 'NAS_LOG_TAIL:'; tail -35 /tmp/ERO1-RAM-WL1-NAS.log; }
SECURE_AP_READY=NO
if [ "$EAPD_RUNNING" = YES ] && [ "$WL1_PACKET_ADDED" -ge 1 ] && [ "$NAS_RUNNING" = YES ] && [ "$NAS_EAPD_UDP_SOCKET" = YES ] && [ "${NAS_LOG_FATAL:-NO}" != YES ] && [ "$WL1_ISUP" = 1 ] && [ "$WL1_AP_VALUE" = 1 ] && [ "$WL1_BSS" = up ] && [ -n "$WL1_BSSID" ] && [ "$WL1_BSSID" != '00:00:00:00:00:00' ]; then
  SECURE_AP_READY=YES
  KEEP_LAN_MAP=1
  echo 'WL1_SECURE_AP_STATE=READY'
  echo 'EAPD_LAN_MAP_RETAINED=YES (RAM only, required for active EAPD mapping)'
else
  echo 'WL1_SECURE_AP_STATE=NOT_CONFIRMED'
  # Do not leave partially initialized authentication services behind after
  # a failed test. Only stop the two daemons launched from this exact payload.
  for _pfile in "$EAPD_PIDFILE" "$NAS_PIDFILE"; do
    _p=$(cat "$_pfile" 2>/dev/null | tr -cd '0-9')
    if [ -n "$_p" ] && [ -r "/proc/$_p/cmdline" ]; then
      tr '\000' ' ' <"/proc/$_p/cmdline" 2>/dev/null | grep -Fq "$BASE/bin/" && kill "$_p" 2>/dev/null || true
    fi
  done
  echo 'TEST_AUTH_DAEMONS_STOPPED_AFTER_FAILED_TEST=YES'
fi
echo 'RESULT=WL1_RAM_WPA2_AP_TEST_COMPLETE'
echo "LOG=$LOG"
