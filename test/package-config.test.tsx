import fs from 'node:fs'
import path from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TopBar } from '../src/components/TopBar'
import { initialUpdateState } from '../src/update-state'

const root = process.cwd()
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))

describe('windows packaging', () => {
  it('renders the visible app name as Game launcher', () => {
    expect(
      renderToStaticMarkup(
        <TopBar
          onQuit={() => {}}
          menuOpen={false}
          onMenuOpenChange={() => {}}
          update={initialUpdateState}
          onCheckUpdate={() => {}}
          onInstallUpdate={() => {}}
        />
      )
    ).toContain('>Game launcher<')
  })

  it('builds a guided NSIS installer alongside the unpacked app', () => {
    expect(pkg.build.productName).toBe('Game launcher')
    expect(pkg.build.win.target).toContain('nsis')
    expect(pkg.build.win.target).toContain('dir')
    expect(pkg.build.nsis.oneClick).toBe(false)
    expect(pkg.build.nsis.allowToChangeInstallationDirectory).toBe(true)
    expect(pkg.build.nsis.createDesktopShortcut).toBe(true)
    expect(pkg.build.nsis.createStartMenuShortcut).toBe(true)
    expect(pkg.scripts['package:installer']).toContain('--win nsis')
  })

  it('publishes full GitHub releases with update metadata', () => {
    expect(pkg.build.publish.provider).toBe('github')
    expect(pkg.build.publish.owner).toBe('ErManoj-Sharma')
    expect(pkg.build.publish.repo).toBe('Game-Launcher')
    expect(pkg.build.publish.releaseType).toBe('release')
  })

  it('ships the header gamepad as the app icon', () => {
    const svg = fs.readFileSync(path.join(root, 'build/icon.svg'), 'utf8')
    expect(svg).toContain('viewBox="0 -8 48 48"')
    expect(svg).toContain('#38bdf8')
    expect(svg).toContain('#2563eb')
    expect(svg).toContain('M13 9h3v3h3v3h-3v3h-3v-3h-3v-3h3z')
  })
})
