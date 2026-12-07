#!/bin/zsh
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:${PATH:-/usr/bin:/bin:/usr/sbin:/sbin}"
SCRIPT_DIR="${0:A:h}"

resolve_node() {
  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi
  for candidate in /opt/homebrew/opt/node*/bin/node(N) /usr/local/opt/node*/bin/node(N); do
    if [[ -x "$candidate" ]]; then
      echo "$candidate"
      return 0
    fi
  done
  return 1
}

NODE_BIN="$(resolve_node)"
exec "$NODE_BIN" "$SCRIPT_DIR/tools/launch.mjs" --app "$@"
