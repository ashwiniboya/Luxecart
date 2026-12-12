import { createBrowserRouter } from "react-router-dom"
import StoreLayout from "@/layouts/StoreLayout"
import AccountLayout from "@/layouts/AccountLayout"
import AdminLayout from "@/layouts/AdminLayout"
import PlaceholderPage from "@/pages/PlaceholderPage"
import Home from "@/pages/public/Home"

const P = (title) => <PlaceholderPage title={title} />

export const router = createBrowserRouter([
  {
    element: <StoreLayout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/shop", element: P("Shop") },
      { path: "/product/:slug", element: P("Product Details") },
      { path: "/cart", element: P("Shopping Cart") },
      { path: "/wishlist", element: P("Wishlist") },
      { path: "/login", element: P("Sign In") },
      { path: "/register", element: P("Create Account") },
      { path: "/forgot-password", element: P("Forgot Password") },
      { path: "/reset-password", element: P("Reset Password") },
      { path: "/verify-email", element: P("Verify Email") },
      { path: "/checkout", element: P("Checkout") },
      { path: "/order-confirmation/:id", element: P("Order Confirmed") },
      {
        element: <AccountLayout />,
        children: [
          { path: "/account/profile", element: P("Profile") },
          { path: "/account/addresses", element: P("Addresses") },
          { path: "/account/orders", element: P("Order History") },
          { path: "/account/orders/:id", element: P("Order Details") },
        ],
      },
    ],
  },
  {
    path: "/admin",
    element: <AdminLayout />,
    children: [
      { index: true, element: P("Dashboard") },
      { path: "products", element: P("Products") },
      { path: "categories", element: P("Categories") },
      { path: "inventory", element: P("Inventory") },
      { path: "orders", element: P("Orders") },
      { path: "customers", element: P("Customers") },
      { path: "reviews", element: P("Reviews") },
    ],
  },
  { path: "*", element: P("Page Not Found") },
])