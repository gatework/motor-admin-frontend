import { describe, expect, it } from 'vitest'

import {
  labelForDataScope,
  mergeVisiblePermissionSelection,
  navigationIdsWithAncestors,
  normalizedIds
} from '@/views/system/role/roleDomain'
import { userRoleSelectionError } from '@/views/system/user/userCreatePolicy'
import { incidentResolutionNoteError } from '@/views/system/monitor/monitorDomain'

describe('role domain policies', () => {
  it('normalizes identifiers and includes navigation ancestors', () => {
    const tree = [{ id: 1, children: [{ id: 2 }, { id: 3 }] }]

    expect(navigationIdsWithAncestors([2], tree)).toEqual([2, 1])
    expect(normalizedIds([10, 2, 1])).toEqual([1, 2, 10])
    expect(labelForDataScope('department_tree')).toBe('当前部门及下级')
  })

  it('preserves hidden permission selections while changing a filtered tree', () => {
    expect(mergeVisiblePermissionSelection([1, 2, 3], [2, 4], [1, 2, 4])).toEqual([2, 3, 4])
  })
})

describe('user action policies', () => {
  it('requires a role only when a newly created user is enabled', () => {
    expect(userRoleSelectionError('enabled', [])).toContain('至少分配一个角色')
    expect(userRoleSelectionError('enabled', [2])).toBe('')
    expect(userRoleSelectionError('disabled', [])).toBe('')
    expect(userRoleSelectionError('enabled', [], false)).toContain('无权分配角色')
  })
})

describe('monitor domain policies', () => {
  it('requires a resolution note for resolved and ignored incidents only', () => {
    expect(incidentResolutionNoteError('resolved', '  ')).toBe('请输入处理说明')
    expect(incidentResolutionNoteError('ignored', '')).toBe('请输入处理说明')
    expect(incidentResolutionNoteError('resolved', '已确认修复')).toBe('')
    expect(incidentResolutionNoteError('open', '')).toBe('')
  })
})
