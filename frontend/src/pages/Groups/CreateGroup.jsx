import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { groupService } from '../../services/groups'
import { useNotification } from '../../context/NotificationContext'
import { PlusIcon, XIcon, UsersIcon } from 'lucide-react'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Card from '../../components/ui/Card'

const GROUP_TYPES = ['Trip', 'Event', 'Household', 'Friends', 'Others']

const CreateGroup = () => {
  const navigate = useNavigate()
  const { showSuccess, showError } = useNotification()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    groupType: 'Friends',
    members: ['']
  })
  const [errors, setErrors] = useState({})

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

  const handleMemberChange = (index, value) => {
    const newMembers = [...formData.members]
    newMembers[index] = value
    setFormData(prev => ({
      ...prev,
      members: newMembers
    }))
  }

  const addMember = () => {
    setFormData(prev => ({
      ...prev,
      members: [...prev.members, '']
    }))
  }

  const removeMember = (index) => {
    if (formData.members.length > 1) {
      const newMembers = formData.members.filter((_, i) => i !== index)
      setFormData(prev => ({
        ...prev,
        members: newMembers
      }))
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Group name is required'
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required'
    }

    const validMembers = formData.members.filter(member => member.trim() !== '')
    if (validMembers.length === 0) {
      newErrors.members = 'At least one member email is required'
    }

    // Validate email format for members
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    const invalidEmails = validMembers.filter(email => !emailRegex.test(email))
    if (invalidEmails.length > 0) {
      newErrors.members = 'Please enter valid email addresses'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // ✅ FIXED: Complete navigation fix
  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateForm()) {
      showError('Please fix the errors and try again')
      return
    }

    try {
      setLoading(true)
      
      const groupPayload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        groupType: formData.groupType,
        members: formData.members
          .filter(member => member.trim() !== '')
          .map(email => email.trim())
      }

      console.log('🚀 Creating group payload:', groupPayload)

      const responseData = await groupService.createGroup(groupPayload)
      console.log('📥 Full response from createGroup:', responseData)
      
      // ✅ FIXED: Extract group ID properly - your backend returns nested data
      const groupId = responseData?._id || responseData?.id
      
      console.log('🔗 Extracted group ID:', groupId)
      
      showSuccess('Group created successfully!')
      
      if (groupId) {
        console.log('🔗 Navigating to group details:', groupId)
        navigate(`/groups/${groupId}`)
      } else {
        console.log('⚠️ No group ID found, going to groups list')
        navigate('/groups')
      }
      
    } catch (error) {
      console.error('Create group error:', error)
      showError(error.response?.data?.error?.message || error.response?.data?.message || 'Failed to create group')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
            Create New Group
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Start sharing expenses with friends and family
          </p>
        </motion.div>

        {/* Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Group Name */}
              <Input
                label="Group Name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="e.g., College Trip, Family Expenses"
                error={errors.name}
                required
              />

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-100 dark:focus:ring-primary-800 transition-all duration-200"
                  placeholder="What is this group for?"
                />
                {errors.description && (
                  <p className="mt-2 text-sm text-red-500">{errors.description}</p>
                )}
              </div>

              {/* Group Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Group Type
                </label>
                <select
                  name="groupType"
                  value={formData.groupType}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-100 dark:focus:ring-primary-800 transition-all duration-200"
                >
                  {GROUP_TYPES.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              {/* Members */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Add Members
                </label>
                <div className="space-y-3">
                  {formData.members.map((member, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <div className="flex-1">
                        <Input
                          type="email"
                          value={member}
                          onChange={(e) => handleMemberChange(index, e.target.value)}
                          placeholder="Enter email address"
                          icon={<UsersIcon size={20} />}
                        />
                      </div>
                      {formData.members.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeMember(index)}
                          icon={<XIcon size={16} />}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        />
                      )}
                    </div>
                  ))}
                </div>
                
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addMember}
                  icon={<PlusIcon size={16} />}
                  className="mt-3"
                >
                  Add Another Member
                </Button>
                
                {errors.members && (
                  <p className="mt-2 text-sm text-red-500">{errors.members}</p>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 pt-6">
                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  onClick={() => navigate('/groups')}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  loading={loading}
                  icon={<PlusIcon size={20} />}
                >
                  Create Group
                </Button>
              </div>
            </form>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}

export default CreateGroup
