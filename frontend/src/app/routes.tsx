import { Navigate, type RouteObject } from 'react-router'
import { PageLoading } from '@/components/layout/PageLoading'
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute'
import { RouteErrorPage } from '@/pages/RouteErrorPage'
import { RootLayout } from './RootLayout'

/*
 * Pages are code-split with the router's `lazy`: each chunk is fetched before the navigation
 * commits, so the current page stays on screen (with the shell's progress bar) meanwhile.
 */
export const appRoutes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <PageLoading />,
    children: [
      { index: true, element: <Navigate to="/products" replace /> },
      {
        path: 'products',
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import('@/features/products/pages/ProductsPage')).ProductsPage,
            }),
          },
          {
            path: ':productId',
            lazy: async () => ({
              Component: (await import('@/features/products/pages/ProductDetailPage'))
                .ProductDetailPage,
            }),
          },
          {
            element: <ProtectedRoute />,
            children: [
              {
                path: 'new',
                lazy: async () => ({
                  Component: (await import('@/features/products/pages/ProductCreatePage'))
                    .ProductCreatePage,
                }),
              },
              {
                path: ':productId/edit',
                lazy: async () => ({
                  Component: (await import('@/features/products/pages/ProductEditPage'))
                    .ProductEditPage,
                }),
              },
            ],
          },
        ],
      },
      {
        path: 'login',
        lazy: async () => ({
          Component: (await import('@/features/auth/pages/LoginPage')).LoginPage,
        }),
      },
      {
        path: 'register',
        lazy: async () => ({
          Component: (await import('@/features/auth/pages/RegisterPage')).RegisterPage,
        }),
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: 'profile',
            lazy: async () => ({
              Component: (await import('@/features/auth/pages/ProfilePage')).ProfilePage,
            }),
          },
        ],
      },
      {
        path: '*',
        lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).NotFoundPage }),
      },
    ],
  },
]
