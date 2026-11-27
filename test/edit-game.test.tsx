import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AddGameModal } from '../src/components/AddGameModal'
import type { GameWithArt } from '../src/types'

describe('edit game dialog', () => {
  const game: GameWithArt = {
    id: 'hades', name: 'Hades', exePath: 'C:\\games\\hades.exe', steamAppId: 1145360, art: {},
  }

  it('opens the shared dialog prefilled for editing, without the add-only poster picker', () => {
    const html = renderToStaticMarkup(
      <AddGameModal open game={game} onClose={() => {}} onSaved={() => {}} />
    )
    expect(html).toContain('Edit game')
    expect(html).toContain('value="Hades"')
    expect(html).toContain('value="C:\\games\\hades.exe"')
    expect(html).toContain('value="1145360"')
    expect(html).not.toContain('Custom poster')
  })

  it('opens the shared dialog empty for adding', () => {
    const html = renderToStaticMarkup(<AddGameModal open onClose={() => {}} onSaved={() => {}} />)
    expect(html).toContain('Add game')
    expect(html).toContain('Custom poster')
  })
})
