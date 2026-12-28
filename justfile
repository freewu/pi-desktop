# Pi Desktop task runner.
# Run `just` to list recipes.

# Use cmd.exe on Windows. Without this, just may find a WSL/MSYS bash and
# fail to resolve Windows npm paths.
set windows-shell := ["cmd.exe", "/d", "/c"]

default:
    @just --list --unsorted

# Install dependencies and rebuild native modules for Electron.
install:
    npm install --ignore-scripts=false

# Clean install from package-lock.json (the same install CI uses).
install-ci:
    npm ci --ignore-scripts=false

# Build and launch the app.
dev:
    npm run dev

# Dev mode with hot reload (may have a race condition).
dev-hot:
    npm run dev:hot

# Launch dev mode with the pseudo-language to spot untranslated text.
[env('PI_DESKTOP_PSEUDO_LANGUAGE', '1')]
dev-pseudo:
    npm run dev

# Build main, preload, and renderer only.
build:
    npm run build

# Launch the built app.
preview:
    npm run preview

# TypeScript project check.
typecheck:
    npm run typecheck

# ESLint, semantic colors, and i18n checks.
lint:
    npm run lint

# Unit tests: all *.test.ts under src/ and resources/, or the paths you pass.
test *args:
    node scripts/run-tests.mjs {{ args }}

# Type-check, lint, and run the unit tests.
check: typecheck lint test

# CI gate: lint and unit tests.
ci: lint test

# Add new translation keys to every language file.
i18n-extract:
    npx --no-install i18next-cli extract

# Remove build outputs (out/ and release/).
clean:
    node -e "const fs = require('node:fs'); for (const dir of ['out', 'release']) fs.rmSync(dir, { recursive: true, force: true })"

# Create an installer for the current platform.
package:
    npm run package

# Create a Linux installer (AppImage).
package-linux:
    npm run package:linux

# Create a Linux AppImage.
package-linux-appimage:
    npm run package:linux:appimage

# Create a macOS installer (dmg + zip).
package-mac:
    npm run package:mac

# Create a macOS dmg.
package-mac-dmg:
    npm run package:mac:dmg

# Create a macOS zip.
package-mac-zip:
    npm run package:mac:zip

# Create Windows installers (nsis + portable).
package-win:
    npm run package:win

# Create the Windows NSIS installer.
package-win-nsis:
    npm run package:win:nsis

# Create the Windows portable executable.
package-win-portable:
    npm run package:win:portable

# Create installers for all three platforms.
package-all:
    npm run package:all
