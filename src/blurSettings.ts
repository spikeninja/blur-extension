export const BLUR_ENABLED_KEY = 'blurEnabled'
export const BLUR_REVEAL_MODE_KEY = 'blurRevealMode'

export type BlurRevealMode = 'click' | 'hover'

export type BlurStorageState = {
  [BLUR_ENABLED_KEY]?: boolean
  [BLUR_REVEAL_MODE_KEY]?: BlurRevealMode
}

export const normalizeBlurRevealMode = (value: unknown): BlurRevealMode =>
  value === 'hover' ? 'hover' : 'click'
