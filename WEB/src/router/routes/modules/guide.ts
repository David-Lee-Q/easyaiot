import type { AppRouteModule } from '@/router/types'

import { LAYOUT } from '@/router/constant'

const guide: AppRouteModule = {
  path: '/guide',
  name: 'Guide',
  component: LAYOUT,
  redirect: '/guide/index',
  meta: {
    hideChildrenInMenu: true,
    icon: 'ant-design:book-outlined',
    title: '操作指南',
    orderNo: 100001,
  },
  children: [
    {
      path: 'index',
      name: 'GuidePage',
      component: () => import('@/views/base/guide/index.vue'),
      meta: {
        title: '操作指南',
        icon: 'ant-design:book-outlined',
        hideMenu: true,
      },
    },
  ],
}

export default guide
