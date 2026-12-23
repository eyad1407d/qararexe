#!/bin/sh
set -eu
BASE=/tmp/ero1-wifi-radio-enable-ram-test-20261221
LOADER="$BASE/lib/ld-linux.so.3"
GUARD="$BASE/lib/libnvram-commit-guard.so"
NAME=${1:-}
[ -n "$NAME" ] || { echo 'usage: run-oem.sh nvram|wlctl|wlconf|nas|eapd [args...]' >&2; exit 64; }
case "$NAME" in nvram|wlctl|wlconf|nas|eapd) ;; *) echo 'blocked OEM executable' >&2; exit 64 ;; esac
shift
case "$NAME" in
  nvram)
    case "${1:-}" in
      get)
        case "${2:-}" in
          boardtype|boardnum|boardrev|lan_ifname|lan_ifnames|sb/1/devid|sb/1/boardflags|sb/1/pa2ga0|sb/1/ccode|sb/1/regrev|0:devid|0:boardtype|wl1_bss_enabled|wl1_ssid|wl1_wsec|wl1_wpa_auth|wl1_akm|wl1_wpa_psk|wl1_crypto|wl1_auth|wl1_channel|wl1_radio|wl1_closed|wl1_mode|wl1_ap|wl1_infra|wl1_ifname|wl1_wme) ;;
          *) echo 'blocked NVRAM read key' >&2; exit 64 ;;
        esac
        ;;
      kernelset)
        [ "${2:-}" = "$BASE/calibration/ERO1-FACTORY-RADIO-CALIBRATION-RAM-ONLY.txt" ] || { echo 'blocked kernelset path' >&2; exit 64; }
        ;;
      set)
        case "${2:-}" in
          wl1_bss_enabled=*|wl1_ssid=*|wl1_wsec=*|wl1_wpa_auth=*|wl1_akm=*|wl1_wpa_psk=*|wl1_crypto=*|wl1_auth=*|wl1_channel=*|wl1_radio=*|wl1_mode=*|wl1_closed=*|wl1_ap=*|wl1_infra=*|wl1_ifname=*|wl1_wme=*|lan_ifname=*|lan_ifnames=*|sb/1/ccode=*|sb/1/regrev=*) ;;
          *) echo 'blocked NVRAM set key' >&2; exit 64 ;;
        esac
        ;;
      *) echo 'blocked NVRAM command; allowed: get/kernelset/set (RAM test only)' >&2; exit 64 ;;
    esac
    ;;
  wlconf)
    [ "${1:-}" = wl1 ] && [ "${2:-}" = up ] || { echo 'blocked wlconf command' >&2; exit 64; }
    ;;
  wlctl)
    case "$*" in
      '-i wl1 revinfo'|'-i wl1 status'|'-i wl1 isup'|'-i wl1 radio'|'-i wl1 bss'|'-i wl1 channel'|'-i wl1 chanspec'|'-i wl1 ssid'|'-i wl1 radio on'|'-i wl1 up'|'-i wl1 ap 1'|'-i wl1 ap'|'-i wl1 bss up') ;;
      *) echo 'blocked wlctl command' >&2; exit 64 ;;
    esac
    ;;
  nas)
    # Embedded getopt string: B:g:h:i:I:k:r:K:l:m:N:p:s:t:v:w:d:ADSF
    # Uppercase -H is NOT supported. This test uses only verified options.
    case "$*" in
      '-F -i wl1 -A -m 128 -w 4 -s ERO1-RAM-TEST-2G -g 3600 -k ERO1-RAM-TEST-2026!') ;;
      *) echo 'blocked NAS invocation' >&2; exit 64 ;;
    esac
    ;;
  eapd)
    case "$*" in '-nas wl1') ;; *) echo 'blocked EAPD invocation; expected OEM selector and interface: -nas wl1' >&2; exit 64 ;; esac
    ;;
esac
[ -x "$LOADER" ] || { echo 'OEM loader missing' >&2; exit 127; }
[ -x "$BASE/bin/$NAME" ] || { echo "OEM executable missing: $NAME" >&2; exit 127; }
export LD_PRELOAD="$GUARD"
exec "$LOADER" --library-path "$BASE/lib" "$BASE/bin/$NAME" "$@"
