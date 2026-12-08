import { useEffect, useState, type ChangeEvent } from 'react'
import {
  BLUR_ENABLED_KEY,
  BLUR_REVEAL_MODE_KEY,
  normalizeBlurRevealMode,
  type BlurRevealMode,
  type BlurStorageState,
} from '@/blurSettings'
import './App.css'

const storageAvailable = typeof chrome !== 'undefined' && Boolean(chrome.storage?.local)

export default function App() {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [revealMode, setRevealMode] = useState<BlurRevealMode | null>(null)

  useEffect(() => {
    if (!storageAvailable) {
      setEnabled(false)
      setRevealMode('click')
      return
    }

    let active = true

    const loadEnabledState = async () => {
      try {
        const result = await chrome.storage.local.get<BlurStorageState>([
          BLUR_ENABLED_KEY,
          BLUR_REVEAL_MODE_KEY,
        ])
        if (active) {
          setEnabled(Boolean(result[BLUR_ENABLED_KEY]))
          setRevealMode(normalizeBlurRevealMode(result[BLUR_REVEAL_MODE_KEY]))
        }
      } catch {
        if (active) {
          setEnabled(false)
          setRevealMode('click')
        }
      }
    }

    void loadEnabledState()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!storageAvailable) {
      return
    }

    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: chrome.storage.AreaName,
    ) => {
      if (areaName !== 'local') {
        return
      }

      if (BLUR_ENABLED_KEY in changes) {
        setEnabled(Boolean(changes[BLUR_ENABLED_KEY].newValue))
      }

      if (BLUR_REVEAL_MODE_KEY in changes) {
        setRevealMode(normalizeBlurRevealMode(changes[BLUR_REVEAL_MODE_KEY].newValue))
      }
    }

    chrome.storage.onChanged.addListener(handleStorageChange)
    return () => chrome.storage.onChanged.removeListener(handleStorageChange)
  }, [])

  const updateEnabled = (nextEnabled: boolean) => {
    const previousEnabled = enabled
    setEnabled(nextEnabled)

    if (!storageAvailable) {
      return
    }

    void chrome.storage.local
      .set({ [BLUR_ENABLED_KEY]: nextEnabled })
      .catch(() => setEnabled(previousEnabled))
  }

  const updateRevealMode = (nextMode: BlurRevealMode) => {
    const previousMode = revealMode
    setRevealMode(nextMode)

    if (!storageAvailable) {
      return
    }

    void chrome.storage.local
      .set({ [BLUR_REVEAL_MODE_KEY]: nextMode })
      .catch(() => setRevealMode(previousMode))
  }

  const handleRevealModeChange = (event: ChangeEvent<HTMLInputElement>) => {
    updateRevealMode(normalizeBlurRevealMode(event.target.value))
  }

  const isEnabled = enabled === true

  return (
    <main className="popup-shell">
      <h1>Blur</h1>

      <div className={`preview ${isEnabled ? 'preview--blurred' : ''}`} aria-hidden="true">
        <div className="preview-scene">
          <span className="preview-tile preview-tile--a" />
          <span className="preview-tile preview-tile--b" />
          <span className="preview-tile preview-tile--c" />
          <span className="preview-tile preview-tile--d" />
        </div>
      </div>

      <p className="description">
        Blurs images, videos, and embeds on every page.
      </p>

      <label className="switch-row">
        <span className="switch-copy">
          <span className="switch-label">Blur mode</span>
          <span className="switch-state" aria-live="polite">
            {enabled === null ? 'Loading' : isEnabled ? 'On' : 'Off'}
          </span>
        </span>
        <input
          className="switch-input"
          type="checkbox"
          checked={isEnabled}
          disabled={enabled === null}
          aria-describedby="blur-hint"
          onChange={(event) => updateEnabled(event.target.checked)}
        />
        <span className="switch-track" aria-hidden="true">
          <span className="switch-thumb" />
        </span>
      </label>

      <fieldset className="reveal-options" disabled={revealMode === null}>
        <legend>Reveal with</legend>
        <div className="reveal-segmented">
          <label className="reveal-option">
            <input
              type="radio"
              name="blur-reveal-mode"
              value="click"
              checked={revealMode === 'click'}
              onChange={handleRevealModeChange}
            />
            <span>Click</span>
          </label>
          <label className="reveal-option">
            <input
              type="radio"
              name="blur-reveal-mode"
              value="hover"
              checked={revealMode === 'hover'}
              onChange={handleRevealModeChange}
            />
            <span>Hover</span>
          </label>
        </div>
      </fieldset>

      <p className="hint" id="blur-hint">
        {revealMode === 'hover'
          ? 'Hover over a blurred item to reveal it.'
          : 'Click a blurred item to reveal it.'}
      </p>
    </main>
  )
}
