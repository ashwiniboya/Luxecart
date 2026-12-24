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
import Cart from '@/pages/shop/Cart'
import Wishlist from '@/pages/shop/Wishlist'
import Checkout from '@/pages/shop/Checkout'
import OrderDetail from '@/pages/shop/OrderDetail'
import Addresses from '@/pages/account/Addresses'
import Orders from '@/pages/account/Orders'
import AdminDashboard from '@/pages/admin/Dashboard'
import AdminProducts from '@/pages/admin/Products'
import AdminProductForm from '@/pages/admin/ProductForm'
import AdminCategories from '@/pages/admin/Categories'
import AdminInventory from '@/pages/admin/Inventory'
import AdminOrders from '@/pages/admin/Orders'
import AdminOrderDetail from '@/pages/admin/AdminOrderDetail'
import AdminCustomers from '@/pages/admin/Customers'
import AdminReviews from '@/pages/admin/Reviews'
import RouteError from '@/components/layout/RouteError'

export const router = createBrowserRouter([
  {
    element: <StoreLayout />,
     errorElement: <RouteError />,
    children: [
      // Open to everyone: only the auth pages
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      { path: '/forgot-password', element: <ForgotPassword /> },
      { path: '/reset-password', element: <ResetPassword /> },
      { path: '/verify-email', element: <VerifyEmail /> },

      // Login required
      { path: '/', element: <ProtectedRoute><Home /></ProtectedRoute> },
      { path: '/shop', element: <ProtectedRoute><Shop /></ProtectedRoute> },
      { path: '/product/:slug', element: <ProtectedRoute><ProductDetail /></ProtectedRoute> },
      { path: '/cart', element: <ProtectedRoute><Cart /></ProtectedRoute> },
      { path: '/wishlist', element: <ProtectedRoute><Wishlist /></ProtectedRoute> },
      // Checkout is built in Phase 8
      { path: '/checkout', element: <ProtectedRoute><Checkout /></ProtectedRoute> },
      { path: '/orders/:id', element: <ProtectedRoute><OrderDetail /></ProtectedRoute> },
      // Login required: customer account
      {
        element: (
          <ProtectedRoute>
            <AccountLayout />
          </ProtectedRoute>
        ),
        children: [
  { path: '/account/profile', element: <Profile /> },
  { path: '/account/addresses', element: <Addresses /> },
  { path: '/account/orders', element: <Orders /> },
],
      },

      // Unknown address: go to login (logged-in users are sent onward from there)
      { path: '*', element: <Navigate to="/login" replace /> },
    ],
  },

  // Admin only (pages come in Phase 11)
  {
    path: '/admin',
    errorElement: <RouteError />,
    element: (
      <AdminRoute>
        <AdminLayout />
      </AdminRoute>
    ),
        children: [
      { index: true, element: <AdminDashboard /> },
      { path: 'products', element: <AdminProducts /> },
      { path: 'products/new', element: <AdminProductForm /> },
      { path: 'products/:id', element: <AdminProductForm /> },
      { path: 'categories', element: <AdminCategories /> },
      { path: 'inventory', element: <AdminInventory /> },
      { path: 'orders', element: <AdminOrders /> },
      { path: 'orders/:id', element: <AdminOrderDetail /> },
      { path: 'customers', element: <AdminCustomers /> },
      { path: 'reviews', element: <AdminReviews /> },
    ],
  },
])