import { describe, expect, it } from 'vitest'

import { flattenNavigationEntries, nodeNavigationPath } from '@/utils/tree'

describe('navigation tree projection', () => {
  it('maps page, link and iframe nodes to their actual navigation targets', () => {
    expect(nodeNavigationPath({ type: 'page', path: '/system/user' })).toBe('/system/user')
    expect(nodeNavigationPath({ type: 'link', path: 'https://example.com/docs' })).toBe(
      'https://example.com/docs'
    )
    expect(
      nodeNavigationPath({
        key: 'status board',
        type: 'iframe',
        path: 'https://status.test'
      })
    ).toBe('/external/iframe/status%20board')
    expect(nodeNavigationPath({ type: 'endpoint', path: '/ignored' })).toBe('')
  })

  it('indexes page, link and iframe nodes for menu search without exposing actions', () => {
    const entries = flattenNavigationEntries([
      {
        key: 'system',
        type: 'catalog',
        name: '系统管理',
        children: [
          {
            key: 'system:user',
            type: 'page',
            name: '用户管理',
            path: '/system/user'
          },
          {
            key: 'docs',
            type: 'link',
            name: '开发文档',
            path: 'https://example.com/docs'
          },
          {
            key: 'status',
            type: 'iframe',
            name: '状态页',
            path: 'https://status.test'
          },
          {
            key: 'PATCH /api/v1/system/users/:id',
            type: 'endpoint',
            name: '编辑用户',
            endpointKey: 'PATCH /api/v1/system/users/:id'
          }
        ]
      }
    ])

    expect(entries).toEqual([
      expect.objectContaining({ type: 'page', path: '/system/user' }),
      expect.objectContaining({
        type: 'link',
        path: 'https://example.com/docs',
        displayPath: 'https://example.com/docs'
      }),
      expect.objectContaining({
        type: 'iframe',
        path: '/external/iframe/status',
        displayPath: 'https://status.test'
      })
    ])
    expect(entries.every((entry) => entry.title.startsWith('系统管理 / '))).toBe(true)
  })
})
