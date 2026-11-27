export type UpdateStatus = 'idle' | 'checking' | 'downloading' | 'ready' | 'up-to-date' | 'error'

export interface UpdateState {
  status: UpdateStatus
  version?: string
  currentVersion?: string
  error?: string
}

export type UpdateEvent =
  | { type: 'checking' }
  | { type: 'available'; version: string }
  | { type: 'downloaded'; version: string }
  | { type: 'not-available' }
  | { type: 'error'; message: string }

export const initialUpdateState: UpdateState = { status: 'idle' }

export function withCurrentVersion(state: UpdateState, version: string): UpdateState {
  return { ...state, currentVersion: version }
}

export function updateStateForEvent(event: UpdateEvent): UpdateState {
  switch (event.type) {
    case 'checking':
      return { status: 'checking' }
    case 'available':
      return { status: 'downloading', version: event.version }
    case 'downloaded':
      return { status: 'ready', version: event.version }
    case 'not-available':
      return { status: 'up-to-date' }
    case 'error':
      return { status: 'error', error: event.message }
  }
}

export function updateToast(state: UpdateState): string | null {
  switch (state.status) {
    case 'ready':
      return `Update ${state.version} is ready — click Update app to install.`
    case 'up-to-date':
      return "You're up to date."
    case 'error':
      return state.error ?? 'Could not check for updates.'
    default:
      return null
  }
}
