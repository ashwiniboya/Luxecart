import { Outlet, useLocation } from "react-router-dom"
import { motion } from "motion/react"
import Navbar from "@/components/layout/Navbar"
import Footer from "@/components/layout/Footer"
import { pageTransition } from "@/lib/motion"

export default function StoreLayout() {
  const { pathname } = useLocation()
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <motion.main key={pathname} {...pageTransition} className="flex-1">
        <Outlet />
      </motion.main>
      <Footer />
    </div>
  )
}