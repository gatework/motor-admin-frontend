/* eslint-disable vue/one-component-per-file */
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import BasicLayout from '@/layouts/BasicLayout.vue'

vi.mock('@/layouts/components/HeaderBar.vue', () => ({
  default: defineComponent({ name: 'HeaderBarStub', template: '<header />' })
}))

vi.mock('@/layouts/components/MultiTabs.vue', () => ({
  default: defineComponent({ name: 'MultiTabsStub', template: '<nav />' })
}))

vi.mock('@/layouts/components/SidebarMenu.vue', () => ({
  default: defineComponent({ name: 'SidebarMenuStub', template: '<aside />' })
}))

function page(name, text) {
  return defineComponent({ name, template: `<main data-page="${name}">${text}</main>` })
}

function createLayoutRouter(extraRoutes = []) {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        component: BasicLayout,
        children: [
          { path: 'first', component: page('FirstPage', '第一页') },
          { path: 'second', component: page('SecondPage', '第二页') },
          { path: 'third', component: page('ThirdPage', '第三页') },
          ...extraRoutes
        ]
      }
    ]
  })
}

async function mountAt(router, path) {
  await router.push(path)
  await router.isReady()
  const wrapper = mount(defineComponent({ render: () => h(RouterView) }), {
    global: {
      plugins: [router, createPinia()],
      stubs: {
        ElButton: defineComponent({ template: '<button><slot /></button>' }),
        ElResult: defineComponent({
          props: {
            title: { type: String, default: '' },
            subTitle: { type: String, default: '' }
          },
          template:
            '<section class="el-result">{{ title }} {{ subTitle }}<slot name="extra" /></section>'
        })
      }
    }
  })
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  setActivePinia(createPinia())
})

describe('basic layout route viewport', () => {
  it('keeps the footer inside the independently scrollable content viewport', async () => {
    const router = createLayoutRouter()
    const wrapper = await mountAt(router, '/first')

    const content = wrapper.find('.basic-layout__content')

    expect(content.exists()).toBe(true)
    expect(content.find('.basic-layout__footer').exists()).toBe(true)
    expect(wrapper.find('.basic-layout__main').element.contains(content.element)).toBe(true)
    expect(document.body.classList.contains('has-app-layout')).toBe(true)
    wrapper.unmount()
    expect(document.body.classList.contains('has-app-layout')).toBe(false)
  })

  it('resets both supported content scroll containers after navigation', async () => {
    const router = createLayoutRouter()
    const wrapper = await mountAt(router, '/first')
    const main = wrapper.find('.basic-layout__main').element
    const content = wrapper.find('.basic-layout__content').element

    main.scrollTop = 320
    main.scrollLeft = 24
    content.scrollTop = 640
    content.scrollLeft = 48

    await router.push('/second')
    await flushPromises()

    expect([main.scrollTop, main.scrollLeft, content.scrollTop, content.scrollLeft]).toEqual([
      0, 0, 0, 0
    ])
    wrapper.unmount()
  })

  it('keeps the latest page visible during consecutive route switches', async () => {
    const router = createLayoutRouter()
    const wrapper = await mountAt(router, '/first')

    const secondNavigation = router.push('/second')
    const thirdNavigation = router.push('/third')
    await Promise.allSettled([secondNavigation, thirdNavigation])
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/third')
    expect(wrapper.find('[data-page="ThirdPage"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('第三页')
    wrapper.unmount()
  })

  it('shows a recoverable error state when a route component throws', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const BrokenPage = defineComponent({
      name: 'BrokenPage',
      setup() {
        throw new Error('broken route')
      }
    })
    const router = createLayoutRouter([{ path: 'broken', component: BrokenPage }])
    const wrapper = await mountAt(router, '/broken')

    expect(wrapper.text()).toContain('页面渲染失败')
    expect(wrapper.text()).toContain('刷新页面')
    expect(consoleError).toHaveBeenCalledWith(
      '[layout] route component render failed',
      expect.objectContaining({ path: '/broken', error: expect.any(Error) })
    )

    wrapper.unmount()
    consoleError.mockRestore()
  })
})
