import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TopBar } from '../src/components/TopBar'
import { initialUpdateState } from '../src/update-state'

const render = (menuOpen: boolean, update = initialUpdateState) =>
  renderToStaticMarkup(
    <TopBar
      onQuit={() => {}}
      menuOpen={menuOpen}
      onMenuOpenChange={() => {}}
      update={update}
      onCheckUpdate={() => {}}
      onInstallUpdate={() => {}}
    />
  )

describe('launcher menu', () => {
  it('replaces the power button with a menu trigger', () => {
    const html = render(false)
    expect(html).toContain('aria-label="Launcher menu"')
    expect(html).toContain('aria-haspopup="menu"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).not.toContain('aria-label="Quit launcher"')
    expect(html).not.toContain('Close launcher')
  })

  it('offers Close launcher and Update app when open', () => {
    const html = render(true)
    expect(html).toContain('aria-expanded="true"')
    expect(html).toContain('role="menu"')
    expect(html).toContain('Close launcher')
    expect(html).toContain('Update app')
    expect(html).not.toContain('Update available')
  })

  it('keeps menu items clickable under the pointer-events-none header', () => {
    const menu = render(true).match(/<div role="menu"[^>]*>/)?.[0]
    expect(menu).toContain('pointer-events-auto')
  })

  it('shows a bell and version only when the update is ready', () => {
    const html = render(true, { status: 'ready', version: '1.0.1' })
    expect(html).toContain('Update available — 1.0.1')
    expect(html).toContain('aria-label="Update available"')
  })

  it('says Up to date and shows the installed version', () => {
    const html = render(true, { status: 'up-to-date', currentVersion: '1.0.0' })
    expect(html).toContain('Up to date · 1.0.0')
    expect(html).not.toContain('aria-label="Update available"')
  })

  it('shows both versions and the bell when an update is ready', () => {
    const html = render(true, {
      status: 'ready',
      version: '1.0.1',
      currentVersion: '1.0.0',
    })
    expect(html).toContain('Update available — 1.0.1')
    expect(html).toContain('installed 1.0.0')
    expect(html).toContain('aria-label="Update available"')
  })

  it('adds the installed version to checking, downloading and error labels', () => {
    expect(render(true, { status: 'checking', currentVersion: '1.0.0' })).toContain(
      'Checking… · 1.0.0'
    )
    expect(
      render(true, { status: 'downloading', version: '1.0.1', currentVersion: '1.0.0' })
    ).toContain('Downloading 1.0.1 · 1.0.0')
    expect(render(true, { status: 'error', error: 'offline', currentVersion: '1.0.0' })).toContain(
      'Update app · 1.0.0'
    )
  })

  it('omits the version suffix before IPC responds', () => {
    expect(render(true)).toContain('Update app')
    expect(render(true)).not.toContain('undefined')
  })
})
