#!/bin/zsh
# Build & install a clickable macOS Desktop .app icon for Antigravity Settings Companion.
# Uses native Swift (CoreGraphics) + sips + iconutil — zero third-party dependencies.
#
# Usage:
#   ./tools/install-macos-app-icon.sh
#   ./tools/install-macos-app-icon.sh --dest "$HOME/Applications/Antigravity Settings.app"

set -euo pipefail

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "Error: install-macos-app-icon.sh is for macOS only." >&2
  exit 1
fi

SCRIPT_DIR="${0:A:h}"
REPO_DIR="${SCRIPT_DIR:h}"
DEST_APP="${HOME}/Desktop/Antigravity Settings.app"
BROWSER_MODE="--app"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dest)
      DEST_APP="$2"
      shift 2
      ;;
    --tab)
      BROWSER_MODE="--tab"
      shift
      ;;
    --brave)
      BROWSER_MODE="--brave"
      shift
      ;;
    --app)
      BROWSER_MODE="--app"
      shift
      ;;
    -h|--help)
      cat <<'EOF'
Install clickable macOS .app launcher for Antigravity Settings Companion.

Options:
  --dest <path>   Destination .app bundle path (default: ~/Desktop/Antigravity Settings.app)
  --app           Launch in standalone Brave app window (default)
  --brave         Launch as a tab in Brave Browser
  --tab           Launch in default system browser
EOF
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

detect_node() {
  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi
  for candidate in \
    /opt/homebrew/bin/node \
    /usr/local/bin/node \
    /opt/homebrew/opt/node*/bin/node(N) \
    /usr/local/opt/node*/bin/node(N)
  do
    if [[ -x "$candidate" ]]; then
      echo "$candidate"
      return 0
    fi
  done
  return 1
}

DETECTED_NODE="$(detect_node || true)"
if [[ -z "$DETECTED_NODE" ]]; then
  echo "Error: Node.js binary not found." >&2
  exit 1
fi

TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/agy-settings-icon.XXXXXX")"
trap 'rm -rf "$TMP_DIR"' EXIT

BASE_PNG="${TMP_DIR}/icon_1024.png"
ICONSET_DIR="${TMP_DIR}/AppIcon.iconset"
ICNS_PATH="${TMP_DIR}/AppIcon.icns"

# 1. Render crisp 1024x1024 macOS HIG-proportioned icon matching icons/icon.svg
/usr/bin/swift - "$BASE_PNG" <<'SWIFT'
import AppKit
import CoreGraphics
import Foundation

let outputPath = CommandLine.arguments[1]
let size: CGFloat = 1024

guard let rep = NSBitmapImageRep(
    bitmapDataPlanes: nil,
    pixelsWide: Int(size),
    pixelsHigh: Int(size),
    bitsPerSample: 8,
    samplesPerPixel: 4,
    hasAlpha: true,
    isPlanar: false,
    colorSpaceName: .deviceRGB,
    bytesPerRow: 0,
    bitsPerPixel: 0
) else {
    fputs("Failed to allocate bitmap\n", stderr)
    exit(1)
}

NSGraphicsContext.saveGraphicsState()
guard let ctx = NSGraphicsContext(bitmapImageRep: rep) else {
    fputs("Failed to create graphics context\n", stderr)
    exit(1)
}
NSGraphicsContext.current = ctx
let cg = ctx.cgContext
cg.setAllowsAntialiasing(true)
cg.setShouldAntialias(true)
cg.interpolationQuality = .high

// macOS Big Sur+ icon geometry: ~824x824 squircle centered in 1024x1024 with soft drop shadow
let margin: CGFloat = 100
let cardSize: CGFloat = size - margin * 2
let cardRect = CGRect(x: margin, y: margin, width: cardSize, height: cardSize)
let cornerRadius: CGFloat = cardSize * 0.225

func color(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1.0) -> CGColor {
    CGColor(srgbRed: r / 255.0, green: g / 255.0, blue: b / 255.0, alpha: a)
}

let cardPath = CGPath(roundedRect: cardRect, cornerWidth: cornerRadius, cornerHeight: cornerRadius, transform: nil)

// Outer soft shadow
cg.saveGState()
cg.setShadow(offset: CGSize(width: 0, height: -18), blur: 34, color: color(0, 0, 0, 0.42))
cg.setFillColor(color(17, 19, 24, 1.0))
cg.addPath(cardPath)
cg.fillPath()
cg.restoreGState()

// Dark neutral gradient fill matching Antigravity native dark UI
cg.saveGState()
cg.addPath(cardPath)
cg.clip()
let bgColors = [color(30, 34, 44), color(14, 16, 21)] as CFArray
if let bgGrad = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: bgColors, locations: [0.0, 1.0]) {
    cg.drawLinearGradient(
        bgGrad,
        start: CGPoint(x: size / 2, y: cardRect.maxY),
        end: CGPoint(x: size / 2, y: cardRect.minY),
        options: []
    )
}

// Subtle top-left blue ambient glow
let glowColors = [color(110, 168, 254, 0.20), color(110, 168, 254, 0.0)] as CFArray
if let glowGrad = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: glowColors, locations: [0.0, 1.0]) {
    cg.drawRadialGradient(
        glowGrad,
        startCenter: CGPoint(x: cardRect.maxX - 180, y: cardRect.maxY - 180),
        startRadius: 10,
        endCenter: CGPoint(x: cardRect.maxX - 180, y: cardRect.maxY - 180),
        endRadius: 460,
        options: []
    )
}
cg.restoreGState()

// Inner rim border (matching icons/icon.svg)
let insetRect = cardRect.insetBy(dx: 16, dy: 16)
let insetPath = CGPath(roundedRect: insetRect, cornerWidth: cornerRadius - 14, cornerHeight: cornerRadius - 14, transform: nil)
cg.setStrokeColor(color(63, 74, 98, 0.72))
cg.setLineWidth(8)
cg.addPath(insetPath)
cg.strokePath()

// Map SVG 128x128 coordinates into cardRect (note CoreGraphics y=0 is bottom)
let scale = cardSize / 128.0
func pt(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
    CGPoint(x: cardRect.minX + x * scale, y: cardRect.maxY - y * scale)
}

// Stylized Antigravity "A" mark with blue gradient
let aPath = CGMutablePath()
aPath.move(to: pt(64, 24))
aPath.addLine(to: pt(96, 98))
aPath.addLine(to: pt(79, 98))
aPath.addLine(to: pt(72, 81))
aPath.addLine(to: pt(56, 81))
aPath.addLine(to: pt(49, 98))
aPath.addLine(to: pt(32, 98))
aPath.closeSubpath()

// Inner triangle cutout of "A"
aPath.move(to: pt(64, 46))
aPath.addLine(to: pt(59, 66))
aPath.addLine(to: pt(69, 66))
aPath.closeSubpath()

cg.saveGState()
cg.setShadow(offset: CGSize(width: 0, height: -8), blur: 18, color: color(110, 168, 254, 0.30))
cg.addPath(aPath)
cg.clip(using: .evenOdd)
let aColors = [color(156, 198, 255), color(94, 154, 252)] as CFArray
if let aGrad = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: aColors, locations: [0.0, 1.0]) {
    cg.drawLinearGradient(
        aGrad,
        start: pt(64, 24),
        end: pt(64, 98),
        options: []
    )
}
cg.restoreGState()

// Settings dial / gear badge at top-right (matching icons/icon.svg)
let badgeCenter = pt(95, 35)
let outerR = 15.0 * scale

// Subtle gear teeth around dial
cg.saveGState()
cg.translateBy(x: badgeCenter.x, y: badgeCenter.y)
cg.setFillColor(color(110, 168, 254, 0.95))
for i in 0..<8 {
    cg.saveGState()
    cg.rotate(by: CGFloat(i) * (.pi / 4.0))
    let tooth = CGRect(x: -3.2 * scale, y: outerR - 1.5 * scale, width: 6.4 * scale, height: 5.5 * scale)
    let toothPath = CGPath(roundedRect: tooth, cornerWidth: 2.2 * scale, cornerHeight: 2.2 * scale, transform: nil)
    cg.addPath(toothPath)
    cg.fillPath()
    cg.restoreGState()
}
cg.restoreGState()

// Dial body & ring
let dialRect = CGRect(x: badgeCenter.x - outerR, y: badgeCenter.y - outerR, width: outerR * 2, height: outerR * 2)
cg.setFillColor(color(24, 31, 46, 1.0))
cg.fillEllipse(in: dialRect)
cg.setStrokeColor(color(110, 168, 254, 1.0))
cg.setLineWidth(3.4 * scale)
cg.strokeEllipse(in: dialRect)

// Dial center dot
let innerR = 4.6 * scale
let dotRect = CGRect(x: badgeCenter.x - innerR, y: badgeCenter.y - innerR, width: innerR * 2, height: innerR * 2)
cg.setFillColor(color(156, 198, 255, 1.0))
cg.fillEllipse(in: dotRect)

NSGraphicsContext.restoreGraphicsState()

guard let pngData = rep.representation(using: .png, properties: [:]) else {
    fputs("Failed to encode PNG\n", stderr)
    exit(1)
}
try pngData.write(to: URL(fileURLWithPath: outputPath))
SWIFT

# 2. Build multi-resolution .iconset -> .icns
mkdir -p "$ICONSET_DIR"
for sz in 16 32 128 256 512; do
  /usr/bin/sips -z "$sz" "$sz" "$BASE_PNG" --out "${ICONSET_DIR}/icon_${sz}x${sz}.png" >/dev/null
  sz2=$((sz * 2))
  /usr/bin/sips -z "$sz2" "$sz2" "$BASE_PNG" --out "${ICONSET_DIR}/icon_${sz}x${sz}@2x.png" >/dev/null
done
/usr/bin/iconutil -c icns "$ICONSET_DIR" -o "$ICNS_PATH"

# 3. Assemble macOS .app bundle
mkdir -p "${DEST_APP}/Contents/MacOS" "${DEST_APP}/Contents/Resources"
cp "$ICNS_PATH" "${DEST_APP}/Contents/Resources/AppIcon.icns"

cat > "${DEST_APP}/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>en</string>
  <key>CFBundleDisplayName</key>
  <string>Antigravity Settings</string>
  <key>CFBundleExecutable</key>
  <string>launch</string>
  <key>CFBundleIconFile</key>
  <string>AppIcon</string>
  <key>CFBundleIdentifier</key>
  <string>local.antigravity.settings-companion</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>Antigravity Settings</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0.0</string>
  <key>CFBundleVersion</key>
  <string>1.0.0</string>
  <key>LSMinimumSystemVersion</key>
  <string>13.0</string>
  <key>LSUIElement</key>
  <true/>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
PLIST

cat > "${DEST_APP}/Contents/MacOS/launch" <<EOF
#!/bin/zsh
set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:\${PATH:-/usr/bin:/bin:/usr/sbin:/sbin}"
REPO_DIR="${REPO_DIR}"
FALLBACK_NODE="${DETECTED_NODE}"
BROWSER_MODE="${BROWSER_MODE}"
LOG_FILE="\${HOME}/Library/Logs/antigravity-settings-companion.log"

resolve_node() {
  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi
  if [[ -x "\$FALLBACK_NODE" ]]; then
    echo "\$FALLBACK_NODE"
    return 0
  fi
  for candidate in /opt/homebrew/opt/node*/bin/node(N) /usr/local/opt/node*/bin/node(N); do
    if [[ -x "\$candidate" ]]; then
      echo "\$candidate"
      return 0
    fi
  done
  return 1
}

notify_error() {
  local msg="\$1"
  /usr/bin/osascript \
    -e 'on run argv' \
    -e 'display alert "Antigravity Settings" message (item 1 of argv) as critical' \
    -e 'end run' \
    -- "\$msg" >/dev/null 2>&1 || true
}

NODE_BIN="\$(resolve_node || true)"
if [[ -z "\$NODE_BIN" ]]; then
  notify_error "Node.js was not found. Install Node.js 18+ (for example via Homebrew)."
  exit 1
fi

LAUNCHER="\${REPO_DIR}/tools/launch.mjs"
if [[ ! -f "\$LAUNCHER" ]]; then
  notify_error "Launcher script not found: \${LAUNCHER}"
  exit 1
fi

mkdir -p "\${HOME}/Library/Logs"
if ! OUTPUT="\$("\$NODE_BIN" "\$LAUNCHER" "\$BROWSER_MODE" 2>&1)"; then
  printf '[%s] launch failed: %s\n' "\$(date -Iseconds)" "\$OUTPUT" >> "\$LOG_FILE"
  notify_error "Launch failed. Check log file: \${LOG_FILE}"
  exit 1
fi
EOF

chmod +x "${DEST_APP}/Contents/MacOS/launch"
/bin/zsh -n "${DEST_APP}/Contents/MacOS/launch"

# Refresh Finder icon cache for this bundle
touch "$DEST_APP"
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$DEST_APP" >/dev/null 2>&1 || true

# Optional preview copy if --preview-png <path> is passed (not needed normally)
echo "Installed: ${DEST_APP}"
echo "Node binary: ${DETECTED_NODE}"
echo "Launch mode: ${BROWSER_MODE}"
