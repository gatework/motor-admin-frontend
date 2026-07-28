import { mount } from '@vue/test-utils'
import { ElMessageBox } from 'element-plus'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import TableAction from '@/components/crud/TableAction.vue'
import { useAccessStore } from '@/stores/access'

vi.mock('vue-router', () => ({
  useRoute: () => ({ meta: { pageKey: 'system.role' } })
}))

function mountActions(actions) {
  return mount(TableAction, {
    props: {
      row: { id: 1 },
      actions
    },
    global: {
      stubs: {
        IconRenderer: true,
        ElButton: { template: '<button><slot /></button>' },
        ElDropdown: { template: '<div><slot /><slot name="dropdown" /></div>' },
        ElDropdownItem: { template: '<div><slot /></div>' },
        ElDropdownMenu: { template: '<div><slot /></div>' },
        ElIcon: { template: '<i><slot /></i>' },
        ElTooltip: { template: '<div><slot /></div>' }
      }
    }
  })
}

describe('TableAction', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useAccessStore().applyContext({
      authorization: {
        capabilities: [
          'system.role.assign_permissions',
          'system.role.update',
          'system.role.delete',
          'system.role.change_status'
        ]
      }
    })
  })

  it('uses the action visibility declared by the page', () => {
    const wrapper = mountActions([
      {
        key: 'authorize',
        label: '授权',
        operation: 'assign_permissions',
        visible: false
      },
      {
        key: 'edit',
        label: '编辑',
        operation: 'update'
      }
    ])

    expect(wrapper.text()).toContain('编辑')
    expect(wrapper.text()).not.toContain('授权')

    const visibleWrapper = mountActions([
      {
        key: 'authorize',
        label: '授权',
        operation: 'assign_permissions'
      }
    ])

    expect(visibleWrapper.text()).toContain('授权')
  })

  it('does not invoke an action when its confirmation is cancelled', async () => {
    const onClick = vi.fn()
    vi.spyOn(ElMessageBox, 'confirm').mockRejectedValueOnce('cancel')
    const wrapper = mountActions([
      { key: 'delete', label: '删除', operation: 'delete', confirm: '确定？', onClick }
    ])

    await wrapper.get('button').trigger('click')

    expect(onClick).not.toHaveBeenCalled()
  })

  it('resolves row-dependent labels and danger state', () => {
    const wrapper = mountActions([
      {
        key: 'lock',
        operation: 'change_status',
        label: (row) => (row.locked ? '解锁' : '锁定'),
        danger: (row) => !row.locked
      }
    ])

    expect(wrapper.text()).toContain('锁定')
  })
})
