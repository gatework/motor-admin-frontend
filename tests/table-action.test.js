import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ElMessageBox } from 'element-plus'

import TableAction from '@/components/crud/TableAction.vue'

const routeActions = vi.hoisted(() => ({}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ meta: { actions: routeActions } })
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

beforeEach(() => {
  Object.keys(routeActions).forEach((key) => delete routeActions[key])
})

describe('TableAction', () => {
  it('resolves semantic actions through the current route action map', () => {
    routeActions.edit = 'PATCH /api/v1/system/roles/:id'

    const wrapper = mountActions([
      {
        key: 'authorize',
        label: '授权',
        action: 'authorize'
      },
      {
        key: 'edit',
        label: '编辑',
        action: 'edit'
      }
    ])

    expect(wrapper.text()).toContain('编辑')
    expect(wrapper.text()).not.toContain('授权')

    delete routeActions.edit
    routeActions.authorize = 'PUT /api/v1/system/roles/:id/permissions'

    const authorizedWrapper = mountActions([
      {
        key: 'authorize',
        label: '授权',
        action: 'authorize'
      }
    ])

    expect(authorizedWrapper.text()).toContain('授权')
  })

  it('does not invoke an action when its confirmation is cancelled', async () => {
    const onClick = vi.fn()
    vi.spyOn(ElMessageBox, 'confirm').mockRejectedValueOnce('cancel')
    routeActions.delete = 'DELETE /api/v1/system/roles/:id'
    const wrapper = mountActions([
      { key: 'delete', label: '删除', action: 'delete', confirm: '确定？', onClick }
    ])

    await wrapper.get('button').trigger('click')

    expect(onClick).not.toHaveBeenCalled()
  })

  it('resolves row-dependent labels and danger state', () => {
    routeActions.lock = 'PATCH /api/v1/system/users/:id/lock'
    const wrapper = mountActions([
      {
        key: 'lock',
        action: (row) => (row.locked ? 'unlock' : 'lock'),
        label: (row) => (row.locked ? '解锁' : '锁定'),
        danger: (row) => !row.locked
      }
    ])

    expect(wrapper.text()).toContain('锁定')
  })
})
