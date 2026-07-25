import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useSettingsStore } from '@/stores/settings'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('data-layout')
  document.documentElement.className = ''
  setActivePinia(createPinia())
})

describe('settings store', () => {
  it('applies layout mode and falls back to side for invalid values', () => {
    const settings = useSettingsStore()

    settings.setLayoutMode('mix')
    expect(settings.layoutMode).toBe('mix')
    expect(document.documentElement.dataset.layout).toBe('mix')

    settings.setLayoutMode('invalid')
    expect(settings.layoutMode).toBe('side')
    expect(document.documentElement.dataset.layout).toBe('side')
  })

  it('syncs dark theme and visual assistance classes to the root element', () => {
    const settings = useSettingsStore()

    settings.setTheme('dark')
    settings.toggleGrayMode(true)
    settings.toggleColorWeakMode(true)

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.classList.contains('gray-mode')).toBe(true)
    expect(document.documentElement.classList.contains('color-weak-mode')).toBe(true)
  })

  it('applies a real global density preference', () => {
    const settings = useSettingsStore()

    settings.setDensity('compact')
    expect(settings.elementSize).toBe('small')
    expect(document.documentElement.dataset.density).toBe('compact')

    settings.setDensity('comfortable')
    expect(settings.elementSize).toBe('large')
  })
})
