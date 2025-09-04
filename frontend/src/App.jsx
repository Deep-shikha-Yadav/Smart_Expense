import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from './hooks/useAuth'
import { useTheme } from './hooks/useTheme'

// Layout Components
import Layout from './components/layout/Layout'
import PublicLayout from './components/layout/PublicLayout'

// Public Pages
import Homepage from './pages/Homepage'
import Login from './pages/Auth/Login'
import Register from './pages/Auth/Register'
import ForgotPassword from './pages/Auth/ForgotPassword'

// Protected Pages
import Dashboard from './pages/Dashboard/Dashboard'
import ExpenseList from './pages/Expenses/ExpenseList'
import AddExpense from './pages/Expenses/AddExpense'
import GroupList from './pages/Groups/GroupList'
import AddGroupExpense from './pages/Groups/AddGroupExpense'

import GroupDetail from './pages/Groups/GroupDetails'          // ✅ ADD
import CreateGroup from './pages/Groups/CreateGroup'          // ✅ ADD
import GroupExpenses from './pages/Groups/GroupExpenses'      // ✅ ADD
import BudgetOverview from './pages/Budget/BudgetOverview'
import SetBudget from './pages/Budget/SetBudget'
import BudgetAlerts from './pages/Budget/BudgetAlerts'
import Analytics from './pages/Analytics/SpendingTrends'

// Page transition variants
const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 }
}

function App() {
  const { user, loading, isAuthenticated } = useAuth()
  const { theme } = useTheme()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center"
        >
          <div className="w-16 h-16 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h3 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-blue-400 bg-clip-text text-transparent">
            SmartExpense
          </h3>
          <p className="text-slate-300 mt-2">Loading your dashboard...</p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark' : ''}`}>
      <AnimatePresence mode="wait">
        <Routes>
          {isAuthenticated && user ? (
            // ✅ PROTECTED ROUTES
            <>
              <Route path="/" element={<Layout />}>
                <Route
                  index
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <Dashboard />
                    </motion.div>
                  }
                />
                <Route
                  path="dashboard"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <Dashboard />
                    </motion.div>
                  }
                />
                <Route
                  path="expenses"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <ExpenseList />
                    </motion.div>
                  }
                />
                <Route
                  path="expenses/add"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <AddExpense />
                    </motion.div>
                  }
                />
                
                {/* ✅ FIXED: Complete Group Routes */}
                <Route
                  path="groups"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <GroupList />
                    </motion.div>
                  }
                />
                <Route
                  path="groups/create"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <CreateGroup />
                    </motion.div>
                  }
                />
                <Route
                  path="groups/:id"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <GroupDetail />
                    </motion.div>
                  }
                />
                <Route
                  path="groups/:id/add-expense"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <AddGroupExpense />
                    </motion.div>
                  }
                />
                <Route
                  path="groups/:id/expenses"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <GroupExpenses />
                    </motion.div>
                  }
                />
                
                {/* Budget Routes */}
                <Route
                  path="budget"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <BudgetOverview />
                    </motion.div>
                  }
                />
                <Route
                  path="budget/set"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <SetBudget />
                    </motion.div>
                  }
                />
                <Route
                  path="budget/edit"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <SetBudget mode="edit" />
                    </motion.div>
                  }
                />
                <Route
                  path="budget/alerts"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <BudgetAlerts />
                    </motion.div>
                  }
                />
                
                <Route
                  path="analytics"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <Analytics />
                    </motion.div>
                  }
                />
              </Route>

              {/* Catch all unknown routes */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </>
          ) : (
            // ❌ PUBLIC ROUTES
            <>
              <Route path="/" element={<PublicLayout />}>
                <Route
                  index
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <Homepage />
                    </motion.div>
                  }
                />
                <Route
                  path="login"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <Login />
                    </motion.div>
                  }
                />
                <Route
                  path="register"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <Register />
                    </motion.div>
                  }
                />
                <Route
                  path="forgot-password"
                  element={
                    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                      <ForgotPassword />
                    </motion.div>
                  }
                />
              </Route>

              {/* Redirect protected routes to login */}
              <Route path="/dashboard" element={<Navigate to="/login" replace />} />
              <Route path="/expenses/*" element={<Navigate to="/login" replace />} />
              <Route path="/groups/*" element={<Navigate to="/login" replace />} />  {/* ✅ FIXED: Added /* for nested routes */}
              <Route path="/budget/*" element={<Navigate to="/login" replace />} />
              <Route path="/analytics" element={<Navigate to="/login" replace />} />

              {/* Catch all unknown routes */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </>
          )}
        </Routes>
      </AnimatePresence>
    </div>
  )
}

export default App
