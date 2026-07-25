import { describe, expect, it } from 'vitest'

import { useCrud } from '@/composables/useCrud'

describe('useCrud', () => {
  it('cleans empty query values and maps pagination', async () => {
    let params = null
    const crud = useCrud({
      listApi: async (query) => {
        params = query
        return { items: [{ id: 1 }], total: 1, page: 1, pageSize: 20 }
      },
      defaultQuery: { keyword: '', status: 'enabled' }
    })

    await crud.loadData()

    expect(params).toEqual({ status: 'enabled', page: 1, pageSize: 20 })
    expect(crud.table.items).toEqual([{ id: 1 }])
  })

  it('keeps the latest response when requests complete out of order', async () => {
    let resolveFirst
    let resolveSecond
    const crud = useCrud({
      listApi: () =>
        new Promise((resolve) => {
          if (!resolveFirst) resolveFirst = resolve
          else resolveSecond = resolve
        })
    })

    const first = crud.loadData()
    const second = crud.loadData()

    resolveSecond({ items: [{ id: 2 }], total: 1 })
    await second
    resolveFirst({ items: [{ id: 1 }], total: 1 })
    await first

    expect(crud.table.items).toEqual([{ id: 2 }])
    expect(crud.table.loading).toBe(false)
  })

  it('omits empty numeric filters instead of coercing them to zero', async () => {
    let params
    const crud = useCrud({
      listApi: async (query) => {
        params = query
        return { items: [], total: 0 }
      },
      defaultQuery: { status: null }
    })

    await crud.loadData()

    expect(params).toEqual({ page: 1, pageSize: 20 })
  })

  it('owns create and edit form state and reloads after saving', async () => {
    const created = []
    const crud = useCrud({
      listApi: async () => ({ items: created, total: created.length }),
      createApi: async (payload) => {
        created.push({ id: 1, ...payload })
      },
      updateApi: async (id, payload) => {
        Object.assign(
          created.find((item) => item.id === id),
          payload
        )
      },
      defaultForm: () => ({ name: '' })
    })

    crud.openCreate()
    crud.editor.form.name = 'Admin'
    await crud.saveEditor()

    expect(crud.editor.visible).toBe(false)
    expect(crud.table.items).toEqual([{ id: 1, name: 'Admin' }])

    crud.openEdit(crud.table.items[0])
    crud.editor.form.name = 'Operator'
    await crud.saveEditor()

    expect(crud.table.items).toEqual([{ id: 1, name: 'Operator' }])
  })
})
