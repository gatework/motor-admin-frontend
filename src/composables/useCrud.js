import { ElMessage, ElMessageBox } from 'element-plus'
import { onScopeDispose, reactive, toRaw } from 'vue'

import { compactQuery, mapSortOrder, omitPagination } from '@/utils/query'

function cloneForm(value) {
  return structuredClone(toRaw(typeof value === 'function' ? value() : value || {}))
}

export function useCrud(options = {}) {
  const {
    listApi,
    createApi,
    updateApi,
    deleteApi,
    defaultForm = {},
    toForm = (record) => record,
    toPayload = (form) => form,
    idKey = 'id',
    defaultQuery = {},
    defaultPageSize = 20,
    pagination = true,
    sortMap = {}
  } = options

  const query = reactive({ ...defaultQuery })
  const table = reactive({
    items: [],
    total: 0,
    page: 1,
    pageSize: defaultPageSize,
    loading: false,
    error: null,
    selectedRows: [],
    sortBy: '',
    sortOrder: ''
  })
  const editor = reactive({
    visible: false,
    mode: 'create',
    loading: false,
    dirty: false,
    error: null,
    record: null,
    form: cloneForm(defaultForm)
  })
  let requestSequence = 0
  let loadController = null
  let mutationQueue = Promise.resolve()

  function buildParams(includePagination = true) {
    const params = compactQuery({ ...query })
    if (table.sortBy && table.sortOrder) {
      params.sortBy = table.sortBy
      params.sortOrder = table.sortOrder
    }
    if (includePagination && pagination) {
      params.page = table.page
      params.pageSize = table.pageSize
    }
    return params
  }

  async function loadData() {
    if (!listApi) return
    const currentRequest = ++requestSequence
    loadController?.abort()
    loadController = new AbortController()
    const { signal } = loadController
    table.loading = true
    table.error = null
    try {
      const response = await listApi(buildParams(), { signal })
      if (signal.aborted || currentRequest !== requestSequence) return
      if (Array.isArray(response)) {
        table.items = response
        table.total = response.length
      } else {
        table.items = response?.items || []
        table.total = response?.total ?? table.items.length
        table.page = response?.page || table.page
        table.pageSize = response?.pageSize || table.pageSize
      }
    } catch (error) {
      if (signal.aborted || error?.code === 'ERR_CANCELED') return
      if (currentRequest !== requestSequence) return
      table.error = error
    } finally {
      if (currentRequest === requestSequence) table.loading = false
    }
  }

  function cancelLoad() {
    requestSequence += 1
    loadController?.abort()
    loadController = null
    table.loading = false
  }

  function runMutation(task) {
    const queued = mutationQueue.then(task, task)
    mutationQueue = queued.catch(() => {})
    return queued
  }

  async function search() {
    table.page = 1
    await loadData()
  }

  async function reset() {
    Object.keys(query).forEach((key) => delete query[key])
    Object.assign(query, { ...defaultQuery })
    table.page = 1
    await loadData()
  }

  function setQuery(payload = {}) {
    Object.assign(query, payload)
  }

  async function handleSizeChange(size) {
    table.pageSize = size
    table.page = 1
    await loadData()
  }

  async function handlePageChange(page) {
    table.page = page
    await loadData()
  }

  async function handleSortChange({ prop, order }) {
    table.sortBy = order ? sortMap[prop] || prop : ''
    table.sortOrder = mapSortOrder(order)
    table.page = 1
    await loadData()
  }

  function handleSelectionChange(rows) {
    table.selectedRows = rows || []
  }

  async function removeRow(row, options = {}) {
    if (!deleteApi) return false
    const { confirm = false, successMessage = '删除成功' } = options
    if (confirm) {
      try {
        await ElMessageBox.confirm('确定删除该记录？', '确认删除', {
          type: 'warning',
          confirmButtonText: '删除',
          cancelButtonText: '取消'
        })
      } catch {
        return false
      }
    }
    return runMutation(async () => {
      await deleteApi(row[idKey])
      ElMessage.success(successMessage)
      if (table.items.length === 1 && table.page > 1) table.page -= 1
      await loadData()
      return true
    })
  }

  function replaceEditorForm(value) {
    Object.keys(editor.form).forEach((key) => delete editor.form[key])
    Object.assign(editor.form, cloneForm(value))
  }

  function openCreate(seed = {}) {
    editor.mode = 'create'
    editor.record = null
    editor.error = null
    editor.dirty = false
    replaceEditorForm({ ...cloneForm(defaultForm), ...seed })
    editor.visible = true
  }

  function openEdit(record) {
    editor.mode = 'edit'
    editor.record = record
    editor.error = null
    editor.dirty = false
    replaceEditorForm(toForm(record))
    editor.visible = true
  }

  function closeEditor({ force = false } = {}) {
    if (editor.loading && !force) return false
    editor.visible = false
    editor.dirty = false
    editor.error = null
    return true
  }

  async function saveEditor({ validate, successMessage = '保存成功' } = {}) {
    if (validate && !(await validate())) return false
    const api = editor.mode === 'create' ? createApi : updateApi
    if (!api) throw new TypeError(`${editor.mode} api is required`)

    return runMutation(async () => {
      editor.loading = true
      editor.error = null
      try {
        const payload = toPayload(cloneForm(editor.form), editor.record)
        const result =
          editor.mode === 'create' ? await api(payload) : await api(editor.record[idKey], payload)
        ElMessage.success(successMessage)
        closeEditor({ force: true })
        await loadData()
        return result
      } catch (error) {
        editor.error = error
        throw error
      } finally {
        editor.loading = false
      }
    })
  }

  function exportParams() {
    return omitPagination(buildParams(false))
  }

  onScopeDispose(cancelLoad)

  return {
    query,
    table,
    editor,
    pagination,
    loadData,
    cancelLoad,
    runMutation,
    reload: loadData,
    search,
    reset,
    setQuery,
    handleSizeChange,
    handlePageChange,
    handleSortChange,
    handleSelectionChange,
    removeRow,
    openCreate,
    openEdit,
    closeEditor,
    saveEditor,
    exportParams
  }
}
