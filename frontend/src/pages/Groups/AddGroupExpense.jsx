import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useParams, useNavigate } from 'react-router-dom'
import { groupService } from '../../services/groups'
import { expenseService } from '../../services/expenses'
import { useNotification } from '../../context/NotificationContext'
import { 
  ArrowLeftIcon, 
  PlusIcon,
  CalendarIcon,
  CreditCardIcon,
  TagIcon,
  UsersIcon,
  DollarSignIcon,
  PercentIcon
} from 'lucide-react'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Card from '../../components/ui/Card'
import { CURRENCY_SYMBOL, EXPENSE_CATEGORIES } from '../../utils/constants'

const SPLIT_TYPES = [
  { value: 'equal', label: 'Split Equally', icon: '=' },
  { value: 'percentage', label: 'By Percentage', icon: '%' },
  { value: 'amount', label: 'By Amount', icon: '₹' },
  { value: 'shares', label: 'By Shares', icon: '#' }
]

const PAYMENT_METHODS = ['Cash', 'Card', 'UPI', 'Net Banking', 'Others']

const AddGroupExpense = () => {
  const { id } = useParams() // Group ID
  const navigate = useNavigate()
  const { showSuccess, showError } = useNotification()
  
  const [group, setGroup] = useState(null)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    amount: '',
    description: '',
    category: 'Food & Dining',
    date: new Date().toISOString().split('T')[0],
    paidBy: '',
    paymentMethod: 'UPI',
    splitType: 'equal',
    notes: ''
  })
  const [splitDetails, setSplitDetails] = useState([])
  const [errors, setErrors] = useState({})

  useEffect(() => {
    fetchGroupDetails()
  }, [id])

  useEffect(() => {
    if (group && group.members) {
      initializeSplitDetails()
    }
  }, [group, formData.splitType])

  const fetchGroupDetails = async () => {
    try {
      const groupData = await groupService.getGroup(id)
      setGroup(groupData)
      
      // Set current user as default payer
      const currentMember = groupData.members?.find(m => m.isActive && m.userId)
      if (currentMember) {
        setFormData(prev => ({
          ...prev,
          paidBy: currentMember.userId
        }))
      }
    } catch (error) {
      showError('Failed to load group details')
      navigate('/groups')
    }
  }

  const initializeSplitDetails = () => {
    const activeMembers = group.members.filter(m => m.isActive) || []
    
    const initialSplits = activeMembers.map(member => ({
      userId: member.userId || member._id,
      name: member.name,
      email: member.email,
      amount: 0,
      percentage: formData.splitType === 'equal' ? 100 / activeMembers.length : 0,
      shares: 1,
      selected: true
    }))
    
    setSplitDetails(initialSplits)
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }))
    }
  }

  const handleSplitChange = (index, field, value) => {
    const newSplits = [...splitDetails]
    newSplits[index][field] = parseFloat(value) || 0
    setSplitDetails(newSplits)
    
    // Recalculate for equal splits
    if (formData.splitType === 'equal') {
      const selectedMembers = newSplits.filter(s => s.selected)
      const equalAmount = parseFloat(formData.amount) / selectedMembers.length || 0
      
      newSplits.forEach(split => {
        if (split.selected) {
          split.amount = equalAmount
        }
      })
      setSplitDetails(newSplits)
    }
  }

  const toggleMemberSelection = (index) => {
    const newSplits = [...splitDetails]
    newSplits[index].selected = !newSplits[index].selected
    setSplitDetails(newSplits)
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Please enter a valid amount'
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required'
    }

    if (!formData.paidBy) {
      newErrors.paidBy = 'Please select who paid'
    }

    const selectedSplits = splitDetails.filter(s => s.selected)
    if (selectedSplits.length === 0) {
      newErrors.splits = 'At least one member must be selected'
    }

    // Validate split amounts
    const totalAmount = parseFloat(formData.amount)
    if (formData.splitType === 'percentage') {
      const totalPercentage = selectedSplits.reduce((sum, s) => sum + s.percentage, 0)
      if (Math.abs(totalPercentage - 100) > 0.01) {
        newErrors.splits = 'Total percentage must equal 100%'
      }
    } else if (formData.splitType === 'amount') {
      const totalSplitAmount = selectedSplits.reduce((sum, s) => sum + s.amount, 0)
      if (Math.abs(totalSplitAmount - totalAmount) > 0.01) {
        newErrors.splits = 'Total split amount must equal expense amount'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const calculateFinalSplits = () => {
    const totalAmount = parseFloat(formData.amount)
    const selectedSplits = splitDetails.filter(s => s.selected)

    return selectedSplits.map(split => {
      let owedAmount = 0

      switch (formData.splitType) {
        case 'equal':
          owedAmount = totalAmount / selectedSplits.length
          break
        case 'percentage':
          owedAmount = (totalAmount * split.percentage) / 100
          break
        case 'amount':
          owedAmount = split.amount
          break
        case 'shares':
          const totalShares = selectedSplits.reduce((sum, s) => sum + s.shares, 0)
          owedAmount = (totalAmount * split.shares) / totalShares
          break
      }

      return {
        userId: split.userId,
        name: split.name,
        email: split.email,
        owedAmount: parseFloat(owedAmount.toFixed(2)),
        amount: split.amount,
        percentage: split.percentage,
        shares: split.shares,
        isPaid: split.userId === formData.paidBy
      }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateForm()) {
      showError('Please fix the errors and try again')
      return
    }

    try {
      setLoading(true)

      const paidByMember = group.members.find(m => m.userId === formData.paidBy || m._id === formData.paidBy)
      
      const expenseData = {
        groupId: id,
        amount: parseFloat(formData.amount),
        description: formData.description.trim(),
        category: formData.category,
        date: new Date(formData.date),
        paidBy: {
          userId: formData.paidBy,
          name: paidByMember?.name || 'Unknown',
          email: paidByMember?.email || ''
        },
        paymentMethod: formData.paymentMethod,
        splitType: formData.splitType,
        splitDetails: calculateFinalSplits(),
        notes: formData.notes.trim(),
        currency: CURRENCY_SYMBOL
      }

      await groupService.addGroupExpense(id, expenseData)
      
      showSuccess('Group expense added successfully!')
      navigate(`/groups/${id}`)

    } catch (error) {
      console.error('Add group expense error:', error)
      showError(error.response?.data?.message || 'Failed to add group expense')
    } finally {
      setLoading(false)
    }
  }

  if (!group) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
      </div>
    )
  }

  const selectedSplits = splitDetails.filter(s => s.selected)
  const totalAmount = parseFloat(formData.amount) || 0

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center space-x-4"
        >
          <Button
            variant="outline"
            size="sm"
            icon={<ArrowLeftIcon size={16} />}
            onClick={() => navigate(`/groups/${id}`)}
          >
            Back
          </Button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              Add Group Expense
            </h1>
            <p className="mt-1 text-gray-600 dark:text-gray-400">
              Add an expense for {group.name}
            </p>
          </div>
        </motion.div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column - Expense Details */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-6 flex items-center">
                <TagIcon size={20} className="mr-2" />
                Expense Details
              </h2>

              <div className="space-y-4">
                <Input
                  label="Amount"
                  type="number"
                  step="0.01"
                  name="amount"
                  value={formData.amount}
                  onChange={handleInputChange}
                  placeholder="0.00"
                  icon={<DollarSignIcon size={20} />}
                  error={errors.amount}
                  required
                />

                <Input
                  label="Description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="What was this expense for?"
                  error={errors.description}
                  required
                />

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Category
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:outline-none"
                  >
                    {EXPENSE_CATEGORIES.map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Date"
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleInputChange}
                  icon={<CalendarIcon size={20} />}
                  required
                />

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Paid By
                  </label>
                  <select
                    name="paidBy"
                    value={formData.paidBy}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:outline-none"
                  >
                    <option value="">Select member</option>
                    {group.members?.filter(m => m.isActive).map(member => (
                      <option key={member.userId || member._id} value={member.userId || member._id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                  {errors.paidBy && (
                    <p className="mt-2 text-sm text-red-500">{errors.paidBy}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Payment Method
                  </label>
                  <select
                    name="paymentMethod"
                    value={formData.paymentMethod}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:outline-none"
                  >
                    {PAYMENT_METHODS.map(method => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Notes (Optional)
                  </label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    rows={3}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:outline-none"
                    placeholder="Any additional notes..."
                  />
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Right Column - Split Details */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-6 flex items-center">
                <UsersIcon size={20} className="mr-2" />
                Split Between
              </h2>

              {/* Split Type Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Split Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {SPLIT_TYPES.map(type => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, splitType: type.value }))}
                      className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${
                        formData.splitType === type.value
                          ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300 dark:border-gray-600 dark:text-gray-400'
                      }`}
                    >
                      <span className="text-lg mr-2">{type.icon}</span>
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Member Split Details */}
              <div className="space-y-3">
                {splitDetails.map((split, index) => (
                  <div
                    key={split.userId}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      split.selected
                        ? 'border-primary-200 bg-primary-50 dark:bg-primary-900/10 dark:border-primary-800'
                        : 'border-gray-200 bg-gray-50 dark:bg-gray-800 dark:border-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          checked={split.selected}
                          onChange={() => toggleMemberSelection(index)}
                          className="w-4 h-4 text-primary-600 bg-gray-100 border-gray-300 rounded focus:ring-primary-500"
                        />
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {split.name}
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            {split.email}
                          </div>
                        </div>
                      </div>
                      
                      {split.selected && (
                        <div className="text-right">
                          <div className="font-semibold text-primary-600 dark:text-primary-400">
                            {CURRENCY_SYMBOL}
                            {formData.splitType === 'equal' && totalAmount > 0
                              ? (totalAmount / selectedSplits.length).toFixed(2)
                              : formData.splitType === 'percentage' && totalAmount > 0
                              ? ((totalAmount * split.percentage) / 100).toFixed(2)
                              : split.amount?.toFixed(2) || '0.00'
                            }
                          </div>
                        </div>
                      )}
                    </div>

                    {split.selected && formData.splitType !== 'equal' && (
                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          step={formData.splitType === 'percentage' ? '0.01' : '0.01'}
                          value={split[formData.splitType] || ''}
                          onChange={(e) => handleSplitChange(index, formData.splitType, e.target.value)}
                          placeholder={
                            formData.splitType === 'percentage' ? '0.00'
                            : formData.splitType === 'shares' ? '1'
                            : '0.00'
                          }
                          className="flex-1 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:border-primary-500 focus:outline-none text-sm"
                        />
                        <span className="text-sm text-gray-500 dark:text-gray-400 min-w-[20px]">
                          {formData.splitType === 'percentage' ? '%' 
                           : formData.splitType === 'shares' ? 'shares'
                           : CURRENCY_SYMBOL}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {errors.splits && (
                <p className="mt-3 text-sm text-red-500">{errors.splits}</p>
              )}

              {/* Split Summary */}
              {totalAmount > 0 && selectedSplits.length > 0 && (
                <div className="mt-6 p-4 bg-gray-100 dark:bg-gray-800 rounded-xl">
                  <h3 className="font-medium text-gray-900 dark:text-white mb-2">Split Summary</h3>
                  <div className="text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Total Amount:</span>
                      <span className="font-medium">{CURRENCY_SYMBOL}{totalAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Split between:</span>
                      <span className="font-medium">{selectedSplits.length} members</span>
                    </div>
                    {formData.splitType === 'equal' && (
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Per person:</span>
                        <span className="font-medium">{CURRENCY_SYMBOL}{(totalAmount / selectedSplits.length).toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Card>
          </motion.div>
        </form>

        {/* Submit Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex justify-end space-x-4"
        >
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(`/groups/${id}`)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={loading}
            icon={<PlusIcon size={20} />}
            onClick={handleSubmit}
          >
            Add Expense
          </Button>
        </motion.div>
      </div>
    </div>
  )
}

export default AddGroupExpense
