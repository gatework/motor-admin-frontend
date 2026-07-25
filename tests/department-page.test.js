import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { listDepartments } from '@/api/system/departments'
import DepartmentPage from '@/views/system/department/index.vue'
import { useUserStore } from '@/stores/user'

vi.mock('@/api/system/departments', () => ({
  createDepartment: vi.fn(),
  deleteDepartment: vi.fn(),
  listDepartments: vi.fn(),
  updateDepartment: vi.fn(),
  updateDepartmentStatus: vi.fn()
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({
    meta: {
      actions: {
        create: 'POST /api/v1/system/departments',
        update: 'PATCH /api/v1/system/departments/:id',
        update_status: 'PATCH /api/v1/system/departments/:id/status',
        destroy: 'DELETE /api/v1/system/departments/:id'
      }
    }
  })
}))

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  listDepartments.mockReset()
  listDepartments.mockResolvedValue([
    {
      id: 1,
      parentId: null,
      name: '总部',
      code: 'headquarters',
      status: 'enabled',
      sortOrder: 0,
      updatedAt: '2026-07-14T00:00:00Z',
      children: []
    }
  ])
})

describe('department page', () => {
  it('renders its page shell and department tree after loading', async () => {
    useUserStore().setProfile({ activeRole: { id: 1, dataScope: 'all' } })

    const wrapper = mount(DepartmentPage, {
      attachTo: document.body,
      global: { plugins: [ElementPlus] }
    })
    await flushPromises()

    expect(listDepartments).toHaveBeenCalledOnce()
    expect(wrapper.text()).toContain('部门管理')
    expect(wrapper.text()).toContain('总部')
    expect(wrapper.text()).toContain('部门总数')
    expect(wrapper.text()).toContain('部门架构 · 1 个部门')
    expect(wrapper.find('.page-container').exists()).toBe(true)
    expect(wrapper.find('.data-table').exists()).toBe(true)
    expect(wrapper.text()).toContain('新增部门')

    wrapper.unmount()
  })

  it('hides root creation but keeps child creation for a scoped role', async () => {
    useUserStore().setProfile({
      activeRole: { id: 2, dataScope: 'current_department' }
    })

    const wrapper = mount(DepartmentPage, {
      attachTo: document.body,
      global: { plugins: [ElementPlus] }
    })
    await flushPromises()

    expect(wrapper.find('.data-table__toolbar').text()).not.toContain('新增部门')
    expect(wrapper.text()).toContain('新增下级')
    wrapper.unmount()
  })
})
