import { describe, expect, it } from 'vitest'
import {
  initialUpdateState,
  updateStateForEvent,
  updateToast,
  withCurrentVersion,
} from '../src/update-state'

describe('update state', () => {
  it('starts idle with no bell and no message', () => {
    expect(initialUpdateState).toEqual({ status: 'idle' })
    expect(updateToast(initialUpdateState)).toBeNull()
  })

  it('reports checking, downloading and ready with the new version', () => {
    expect(updateStateForEvent({ type: 'checking' })).toEqual({ status: 'checking' })
    expect(updateStateForEvent({ type: 'available', version: '1.0.1' })).toEqual({
      status: 'downloading',
      version: '1.0.1',
    })
    expect(updateStateForEvent({ type: 'downloaded', version: '1.0.1' })).toEqual({
      status: 'ready',
      version: '1.0.1',
    })
  })

  it('reports no update and failures without a bell', () => {
    expect(updateStateForEvent({ type: 'not-available' })).toEqual({ status: 'up-to-date' })
    expect(updateStateForEvent({ type: 'error', message: 'offline' })).toEqual({
      status: 'error',
      error: 'offline',
    })
    expect(updateToast({ status: 'error', error: 'offline' })).toBe('offline')
  })

  it('gives manual check results a visible message', () => {
    expect(updateToast({ status: 'ready', version: '1.0.1' })).toBe(
      'Update 1.0.1 is ready — click Update app to install.'
    )
    expect(updateToast({ status: 'up-to-date' })).toBe("You're up to date.")
  })

  it('carries the installed version alongside update status', () => {
    expect(withCurrentVersion({ status: 'up-to-date' }, '1.0.0')).toEqual({
      status: 'up-to-date',
      currentVersion: '1.0.0',
    })
  })
})
