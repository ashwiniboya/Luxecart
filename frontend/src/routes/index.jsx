import { createBrowserRouter, Navigate } from 'react-router-dom'

import StoreLayout from '@/layouts/StoreLayout'
import AccountLayout from '@/layouts/AccountLayout'
import AdminLayout from '@/layouts/AdminLayout'

import ProtectedRoute from '@/routes/ProtectedRoute'
import AdminRoute from '@/routes/AdminRoute'

import Home from '@/pages/public/Home'
import PlaceholderPage from '@/pages/PlaceholderPage'

import Login from '@/pages/auth/Login'
import Register from '@/pages/auth/Register'
import ForgotPassword from '@/pages/auth/ForgotPassword'
import ResetPassword from '@/pages/auth/ResetPassword'
import VerifyEmail from '@/pages/auth/VerifyEmail'

import Profile from '@/pages/account/Profile'
import Shop from '@/pages/shop/Shop'
import ProductDetail from '@/pages/shop/ProductDetail'

export const router = createBrowserRouter([
  {
    element: <StoreLayout />,
    children: [
      // Open to everyone: only the auth pages
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      { path: '/forgot-password', element: <ForgotPassword /> },
      { path: '/reset-password', element: <ResetPassword /> },
      { path: '/verify-email', element: <VerifyEmail /> },

      // Login required: homepage
      {
        path: '/',
        element: (
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        ),
      },

      // Login required: shop (real page comes in Phase 5)
      {
        path: '/shop',
        element: (
          <ProtectedRoute>
            <Shop />
          </ProtectedRoute>
        ),
      },
      {
  path: '/product/:slug',
  element: (
    <ProtectedRoute>
      <ProductDetail />
    </ProtectedRoute>
  ),
},

      // Login required: customer account
      {
        element: (
          <ProtectedRoute>
            <AccountLayout />
          </ProtectedRoute>
        ),
        children: [{ path: '/account/profile', element: <Profile /> }],
      },

      // Unknown address: go to login (logged-in users are sent onward from there)
      { path: '*', element: <Navigate to="/login" replace /> },
    ],
  },

  // Admin only (pages come in Phase 11)
  {
    path: '/admin',
    element: (
      <AdminRoute>
        <AdminLayout />
      </AdminRoute>
    ),
    children: [{ index: true, element: <PlaceholderPage /> }],
  },
])