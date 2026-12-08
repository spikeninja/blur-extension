import {
  BLUR_ENABLED_KEY,
  BLUR_REVEAL_MODE_KEY,
  normalizeBlurRevealMode,
  type BlurRevealMode,
  type BlurStorageState,
} from '@/blurSettings'

const STYLE_ID = 'blur-extension-style'
const REVEALED_CLASS = 'blur-revealed'
const CLICK_MODE_CLASS = 'blur-reveal-click'
const HOVER_MODE_CLASS = 'blur-reveal-hover'
const MEDIA_SELECTOR = [
  'img',
  'video',
  'iframe',
  'div[style*="url" i]',
  'span[style*="url" i]',
  'a[style*="url" i]',
  'i[style*="url" i]',
].join(', ')

const BLUR_CSS = `
img, video, iframe,
div[style*="url" i], span[style*="url" i],
a[style*="url" i], i[style*="url" i] {
  transition: filter 180ms ease;
}

:is(img, video, iframe,
    div[style*="url" i], span[style*="url" i],
    a[style*="url" i], i[style*="url" i]):not(.${REVEALED_CLASS}) {
  filter: blur(15px) !important;
}

html.${CLICK_MODE_CLASS} :is(img, video, iframe,
    div[style*="url" i], span[style*="url" i],
    a[style*="url" i], i[style*="url" i]):not(.${REVEALED_CLASS}) {
  cursor: pointer;
}

html.${CLICK_MODE_CLASS} iframe:not(.${REVEALED_CLASS}) {
  pointer-events: none !important;
}

html.${HOVER_MODE_CLASS} :is(img, video, iframe,
    div[style*="url" i], span[style*="url" i],
    a[style*="url" i], i[style*="url" i]) {
  filter: blur(15px) !important;
}

html.${HOVER_MODE_CLASS} :is(img, video, iframe,
    div[style*="url" i], span[style*="url" i],
    a[style*="url" i], i[style*="url" i]):hover {
  filter: none !important;
}
`

let blurEnabled = false
let revealMode: BlurRevealMode = 'click'
let blurStyleElement: HTMLStyleElement | null = null

const createStyleElement = () => {
  const styleElement = document.createElement('style')
  styleElement.id = STYLE_ID
  styleElement.textContent = BLUR_CSS
  return styleElement
}

const setRevealMode = (nextMode: BlurRevealMode) => {
  revealMode = nextMode
  document.documentElement.classList.toggle(CLICK_MODE_CLASS, nextMode === 'click')
  document.documentElement.classList.toggle(HOVER_MODE_CLASS, nextMode === 'hover')
}

const setBlurEnabled = (nextEnabled: boolean) => {
  blurEnabled = nextEnabled

  if (nextEnabled) {
    if (!blurStyleElement?.isConnected) {
      blurStyleElement = createStyleElement()
      const styleParent = document.head ?? document.documentElement
      styleParent.appendChild(blurStyleElement)
    }
    return
  }

  blurStyleElement?.remove()
  blurStyleElement = null
}

const findIframeAtPoint = (event: MouseEvent) => {
  const iframes = document.querySelectorAll<HTMLIFrameElement>(`iframe:not(.${REVEALED_CLASS})`)

  for (let index = iframes.length - 1; index >= 0; index -= 1) {
    const iframe = iframes[index]
    const rect = iframe.getBoundingClientRect()
    const isWithinFrame =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom

    if (isWithinFrame) {
      return iframe
    }
  }

  return null
}

document.addEventListener(
  'click',
  (event) => {
    if (!blurEnabled || revealMode !== 'click' || !(event.target instanceof Element)) {
      return
    }

    const mediaElement = event.target.closest(MEDIA_SELECTOR) ?? findIframeAtPoint(event)

    if (!mediaElement || mediaElement.classList.contains(REVEALED_CLASS)) {
      return
    }

    event.preventDefault()
    event.stopPropagation()
    mediaElement.classList.add(REVEALED_CLASS)
  },
  true,
)

setRevealMode(revealMode)

void chrome.storage.local
  .get<BlurStorageState>([BLUR_ENABLED_KEY, BLUR_REVEAL_MODE_KEY])
  .then((result) => {
    setRevealMode(normalizeBlurRevealMode(result[BLUR_REVEAL_MODE_KEY]))
    setBlurEnabled(Boolean(result[BLUR_ENABLED_KEY]))
  })
  .catch(() => setBlurEnabled(false))

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') {
    return
  }

  if (BLUR_REVEAL_MODE_KEY in changes) {
    setRevealMode(normalizeBlurRevealMode(changes[BLUR_REVEAL_MODE_KEY].newValue))
  }

  if (BLUR_ENABLED_KEY in changes) {
    setBlurEnabled(Boolean(changes[BLUR_ENABLED_KEY].newValue))
  }
})
