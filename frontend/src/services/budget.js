import api from './api'

export const budgetService = {
  // Get budgets
  getBudgets: async (params = {}) => {
    const response = await api.get('/budgets', { params })
    return response.data.data
  },

  // Get current month budget
  getCurrentBudget: async () => {
    const response = await api.get('/budgets/current')
    return response.data.data
  },

  // Create budget
  createBudget: async (budgetData) => {
    const response = await api.post('/budgets', budgetData)
    return response.data.data
  },

  // Update budget
  updateBudget: async (id, budgetData) => {
    const response = await api.put(`/budgets/${id}`, budgetData)
    return response.data.data
  },

  // ✅ NEW: Delete budget
  deleteBudget: async (id) => {
    console.log('🗑️ Deleting budget with ID:', id)
    try {
      const response = await api.delete(`/budgets/${id}`)
      console.log('✅ Delete response:', response.data)
      return response.data
    } catch (error) {
      console.error('❌ Delete budget error:', error.response?.data || error.message)
      throw error
    }
  },

  // Get budget alerts
  getBudgetAlerts: async () => {
    const response = await api.get('/budgets/alerts')
    return response.data.data || []
  },

  // ✅ NEW: Dismiss alert
  dismissAlert: async (alertId) => {
    const response = await api.patch(`/budgets/alerts/${alertId}/dismiss`)
    return response.data
  }
}
