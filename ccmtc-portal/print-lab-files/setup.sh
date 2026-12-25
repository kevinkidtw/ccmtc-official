#!/bin/bash
# PrintLab 老師版一鍵安裝（Mac）。用法：bash -c "$(curl -fsSL 網址/setup.sh)"
main() {
  set -euo pipefail
  local base='https://ccmtc.tw/print-lab' file='PrintLab-Teacher-v8.zip' sha='8dc89fbd2734d7627995edb8f7b5a5e235d438f57a280505ef7aba8bba76774e' target="$HOME/PrintLab-Teacher" uv zip
  stop() { echo "停下來了：$1" >&2; exit 1; }
  [[ $(uname -s) == Darwin && $(sysctl -n hw.optional.arm64 2>/dev/null) == 1 ]] || stop '老師版需要 Apple 晶片（M1 以後）的 Mac。'
  work=$(mktemp -d)  # 不用 local：結束時的清理還要用到
  trap 'rm -rf "$work"' EXIT
  zip=${PRINTLAB_PACKAGE:-}
  if [[ -z $zip ]]; then
    [[ $base == https://* ]] || stop '安裝指令還沒有設定下載網址，請通知中心。'
    zip="$work/package.zip"
    echo '下載老師版…'
    curl -fsSL --retry 3 -o "$zip" "$base/$file" || stop '下載失敗，請檢查網路後再試。'
  fi
  [[ $(shasum -a 256 "$zip" | cut -d' ' -f1) == "$sha" ]] || stop '安裝包和校驗碼不符，沒有安裝。請通知中心。'
  if [[ -e $target && ! -f $target/scripts/teacher.py ]]; then stop "$target 已經有別的東西，請先移開。"; fi
  ditto -x -k "$zip" "$work/new"
  mkdir -p "$target"
  ditto "$work/new/PrintLab-Teacher" "$target"  # 只覆蓋程式；設定、專案與投件碼在 Runtime 和 Project，會保留
  chmod 700 "$target"  # 這台 Mac 的其他帳號不能讀寫
  uv="$target/Runtime/tools/uv-0.14.0/uv"  # 固定版本並核對，只放在老師版資料夾
  if [[ ! -x $uv ]]; then
    echo '下載 uv（安裝套件的工具）…'
    curl -fsSL --retry 3 -o "$work/uv.tar.gz" https://github.com/astral-sh/uv/releases/download/0.14.0/uv-aarch64-apple-darwin.tar.gz || stop '下載失敗，請檢查網路後再試。'
    [[ $(shasum -a 256 "$work/uv.tar.gz" | cut -d' ' -f1) == 9f29a3f22aff771cb5695eb5e3f77e359177e6d09ea0278b0aa3928ec6b63fb1 ]] || stop 'uv 和官方校驗碼不符，沒有安裝。請通知中心。'
    tar -xzf "$work/uv.tar.gz" -C "$work"
    mkdir -p "$(dirname "$uv")"
    mv "$work/uv-aarch64-apple-darwin/uv" "$uv"
  fi
  export PATH="$(dirname "$uv"):$PATH"
  cd "$target"
  "$uv" run --quiet --no-project --python 3.13 scripts/setup.py ${PRINTLAB_YES:+--yes}
}
main
