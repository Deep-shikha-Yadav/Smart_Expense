const Group = require('../models/Group');
const GroupExpense = require('../models/GroupExpense');
const Settlement = require('../models/Settlement');
const { sendGroupInvitationEmail } = require('../services/emailService');
const { calculateSplitAmounts, calculateGroupBalances } = require('../services/calculationService');
const { formatGroupForAPI, formatSuccessResponse, formatErrorResponse } = require('../utils/formatters');
const { HTTP_STATUS, SUCCESS_MESSAGES } = require('../utils/constants');
const { asyncHandler } = require('../middleware/errorHandler');
const { generateRandomString } = require('../utils/helpers');

// Create new group
// In controllers/groupController.js
// In controllers/groupController.js
// In controllers/groupController.js
// In controllers/groupController.js
const createGroup = asyncHandler(async (req, res) => {
  console.log('=== CREATE GROUP WITH EMAILS ===');
  console.log('📥 Raw request body:', req.body);
  console.log('📥 User info:', req.user ? { id: req.user._id, email: req.user.email } : 'No user');

  const { name, description, groupType, members } = req.body;

  // Validate required fields
  if (!name || !description || !groupType || !members) {
    console.log('❌ Missing required fields:', { name: !!name, description: !!description, groupType: !!groupType, members: !!members });
    return res.status(400).json({
      success: false,
      error: {
        message: 'Missing required fields',
        details: {
          name: !name ? 'Name is required' : null,
          description: !description ? 'Description is required' : null,
          groupType: !groupType ? 'Group type is required' : null,
          members: !members ? 'Members array is required' : null
        }
      }
    });
  }

  console.log('✅ All required fields present');
  console.log('📥 Received members:', members, 'Type:', Array.isArray(members) ? 'array' : typeof members);

  try {
    // Handle member format
    const memberEmails = members.map((member, index) => {
      console.log(`Processing member ${index}:`, member, 'Type:', typeof member);
      
      if (typeof member === 'string') {
        return member.trim();
      } else if (typeof member === 'object' && member.email) {
        return member.email.trim();
      } else {
        throw new Error(`Invalid member format at index ${index}: ${JSON.stringify(member)}`);
      }
    });

    console.log('✅ Processed member emails:', memberEmails);

    // ✅ FIXED: Create member objects WITH invitation tokens
    const memberObjects = memberEmails.map(email => {
      const inviteToken = generateRandomString(32); // Generate unique token
      return {
        userId: null,
        email: email,
        name: email.split('@')[0],
        joinedAt: new Date(),
        isActive: false, // Will be activated when they accept invitation
        invitationToken: inviteToken, // ✅ Add invitation token
        invitedAt: new Date(),
        invitedBy: req.user._id,
        canAddExpenses: true,
        canViewAllExpenses: true,
        canSettleUp: true
      };
    });

    console.log('✅ Created member objects with invitation tokens');

    const group = await Group.create({
      name: name.trim(),
      description: description.trim(),
      groupType,
      adminId: req.user._id,
      members: [
        // Current user as admin (already active)
        {
          userId: req.user._id,
          email: req.user.email,
          name: req.user.fullName,
          joinedAt: new Date(),
          isActive: true,
          canAddExpenses: true,
          canViewAllExpenses: true,
          canSettleUp: true
        },
        // ✅ FIXED: Add invited members with tokens
        ...memberObjects
      ]
    });

    console.log('✅ Group created with ID:', group._id);

    // ✅ SEND INVITATION EMAILS
    const emailPromises = memberObjects.map(async (member) => {
      try {
        console.log(`📧 Sending invitation to: ${member.email}`);
        
        const emailResult = await sendGroupInvitationEmail(
          member.email,           // inviteeEmail
          req.user.fullName,      // inviterName  
          group.name,             // groupName
          member.invitationToken  // inviteToken
        );
        
        console.log(`✅ Email sent to ${member.email}:`, emailResult);
        return { email: member.email, status: 'sent', result: emailResult };
      } catch (error) {
        console.error(`❌ Failed to send email to ${member.email}:`, error.message);
        return { email: member.email, status: 'failed', error: error.message };
      }
    });

    // Wait for all emails to be processed (but don't block group creation)
    const emailResults = await Promise.allSettled(emailPromises);
    
    const successfulEmails = emailResults
      .filter(result => result.status === 'fulfilled' && result.value.status === 'sent')
      .map(result => result.value);
    
    const failedEmails = emailResults
      .filter(result => result.status === 'rejected' || (result.status === 'fulfilled' && result.value.status === 'failed'))
      .map(result => result.status === 'fulfilled' ? result.value : { status: 'failed', error: result.reason });

    console.log('📊 Email Results:', {
      total: emailResults.length,
      successful: successfulEmails.length,
      failed: failedEmails.length
    });

    // ✅ FIXED: Return the group with proper ID format
    const formattedGroup = formatGroupForAPI(group);
    formattedGroup.isAdmin = true;
    formattedGroup.isMember = true;
    
    // ✅ CRITICAL: Make sure _id is at the top level
    const responseData = {
      ...formattedGroup,
      _id: group._id,
      id: group._id, // Include both for compatibility
      emailResults: { // ✅ Add email sending results
        sent: successfulEmails.length,
        failed: failedEmails.length,
        details: emailResults.map(r => r.status === 'fulfilled' ? r.value : { status: 'failed', error: r.reason?.message })
      }
    };

    console.log('📤 Sending response with group ID:', responseData._id);

    // ✅ UPDATED: Success message includes email status
    let message = 'Group created successfully!';
    if (successfulEmails.length > 0) {
      message += ` Invitations sent to ${successfulEmails.length} member(s).`;
    }
    if (failedEmails.length > 0) {
      message += ` Warning: ${failedEmails.length} invitation(s) failed to send.`;
    }

    res.status(201).json({
      success: true,
      data: responseData,
      message: message
    });

  } catch (error) {
    console.error('❌ Group creation error:', error.message);
    console.error('❌ Error stack:', error.stack);
    
    res.status(400).json({
      success: false,
      error: {
        message: error.message,
        type: error.constructor.name
      }
    });
  }
});




// Get user groups
// In controllers/groupController.js - getUserGroups
const getUserGroups = asyncHandler(async (req, res) => {
  const groups = await Group.find({
    'members.userId': req.user._id,
    'members.isActive': true
  }).sort({ lastActivityAt: -1 });

  const formattedGroups = groups.map(group => {
    const formatted = formatGroupForAPI(group);
    formatted.isAdmin = group.isAdmin(req.user._id);
    formatted.isMember = group.isMember(req.user._id);
    // Ensure we have consistent ID format
    formatted.id = group._id;
    formatted._id = group._id;
    return formatted;
  });

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(formattedGroups, 'Groups retrieved successfully')
  );
});


// Get single group
const getGroup = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);

  if (!group) {
    return res.status(HTTP_STATUS.NOT_FOUND).json(
      formatErrorResponse('Group not found', [], 'GROUP_NOT_FOUND')
    );
  }

  if (!group.isMember(req.user._id)) {
    return res.status(HTTP_STATUS.FORBIDDEN).json(
      formatErrorResponse('Access denied', [], 'ACCESS_DENIED')
    );
  }

  const formattedGroup = formatGroupForAPI(group);
  formattedGroup.isAdmin = group.isAdmin(req.user._id);
  formattedGroup.isMember = true;

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(formattedGroup, 'Group retrieved successfully')
  );
});

// Add group expense
// In controllers/groupController.js
const addGroupExpense = asyncHandler(async (req, res) => {
  const { groupId } = req.params;
  const expenseData = req.body;

  console.log('📥 Creating group expense:', expenseData);

  const group = await Group.findById(groupId);
  if (!group || !group.isMember(req.user._id)) {
    return res.status(HTTP_STATUS.FORBIDDEN).json(
      formatErrorResponse('Access denied', [], 'ACCESS_DENIED')
    );
  }

  // ✅ FIXED: Handle paidBy format properly
  let paidByData;
  if (typeof expenseData.paidBy === 'string') {
    // If it's just a user ID, find the member details
    const paidByMember = group.members.find(m => 
      (m.userId && m.userId.toString() === expenseData.paidBy) || 
      (m._id && m._id.toString() === expenseData.paidBy)
    );
    
    if (!paidByMember) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json(
        formatErrorResponse('Invalid paidBy user', [], 'INVALID_PAYER')
      );
    }

    paidByData = {
      userId: expenseData.paidBy,
      name: paidByMember.name,
      email: paidByMember.email
    };
  } else {
    paidByData = expenseData.paidBy;
  }

  // ✅ FIXED: Process split details properly
  const processedSplitDetails = expenseData.splitDetails.map(split => ({
    userId: split.userId,
    name: split.name,
    email: split.email,
    amount: split.amount || 0,
    percentage: split.percentage || 0,
    shares: split.shares || 1,
    owedAmount: split.owedAmount,
    isPaid: split.isPaid || split.userId === paidByData.userId
  }));

  try {
    const groupExpense = await GroupExpense.create({
      groupId: groupId,
      addedBy: req.user._id,
      amount: expenseData.amount,
      description: expenseData.description,
      category: expenseData.category,
      date: expenseData.date,
      paidBy: paidByData,
      paymentMethod: expenseData.paymentMethod || 'UPI',
      splitType: expenseData.splitType,
      splitDetails: processedSplitDetails,
      notes: expenseData.notes || '',
      currency: expenseData.currency || '₹'
    });

    console.log('✅ Group expense created:', groupExpense._id);

    res.status(HTTP_STATUS.CREATED).json(
      formatSuccessResponse(groupExpense, 'Group expense added successfully')
    );

  } catch (error) {
    console.error('❌ Group expense creation error:', error);
    res.status(HTTP_STATUS.BAD_REQUEST).json(
      formatErrorResponse(error.message, [], 'EXPENSE_CREATION_FAILED')
    );
  }
});


// Get group expenses
const getGroupExpenses = asyncHandler(async (req, res) => {
  const { groupId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const group = await Group.findById(groupId);
  if (!group || !group.isMember(req.user._id)) {
    return res.status(HTTP_STATUS.FORBIDDEN).json(
      formatErrorResponse('Access denied', [], 'ACCESS_DENIED')
    );
  }

  const expenses = await GroupExpense.find({ groupId })
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const totalExpenses = await GroupExpense.countDocuments({ groupId });

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse({
      expenses,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalExpenses / limit),
        totalExpenses,
        hasNext: page < Math.ceil(totalExpenses / limit),
        hasPrev: page > 1
      }
    }, 'Group expenses retrieved successfully')
  );
});

// Get group balances
const getGroupBalances = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  const group = await Group.findById(groupId);
  if (!group || !group.isMember(req.user._id)) {
    return res.status(HTTP_STATUS.FORBIDDEN).json(
      formatErrorResponse('Access denied', [], 'ACCESS_DENIED')
    );
  }

  const groupExpenses = await GroupExpense.find({ 
    groupId,
    isActive: true 
  });

  const settlements = calculateGroupBalances(groupExpenses);

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse({
      settlements,
      totalGroupExpenses: groupExpenses.length,
      totalAmount: groupExpenses.reduce((sum, exp) => sum + exp.amount, 0)
    }, 'Group balances calculated successfully')
  );
});

// Create settlement
const createSettlement = asyncHandler(async (req, res) => {
  const { groupId, payeeId, amount, description } = req.body;

  const group = await Group.findById(groupId);
  if (!group || !group.isMember(req.user._id)) {
    return res.status(HTTP_STATUS.FORBIDDEN).json(
      formatErrorResponse('Access denied', [], 'ACCESS_DENIED')
    );
  }

  const payeeUser = await User.findById(payeeId);
  if (!payeeUser) {
    return res.status(HTTP_STATUS.NOT_FOUND).json(
      formatErrorResponse('Payee not found', [], 'USER_NOT_FOUND')
    );
  }

  const settlement = await Settlement.create({
    groupId,
    payer: {
      userId: req.user._id,
      name: req.user.fullName,
      email: req.user.email
    },
    payee: {
      userId: payeeId,
      name: payeeUser.fullName,
      email: payeeUser.email
    },
    amount,
    description,
    createdBy: req.user._id
  });

  res.status(HTTP_STATUS.CREATED).json(
    formatSuccessResponse(settlement, 'Settlement created successfully')
  );
});

// Mark settlement as completed
const completeSettlement = asyncHandler(async (req, res) => {
  const { settlementId } = req.params;
  const { method, transactionId, notes } = req.body;

  const settlement = await Settlement.findById(settlementId);
  if (!settlement) {
    return res.status(HTTP_STATUS.NOT_FOUND).json(
      formatErrorResponse('Settlement not found', [], 'SETTLEMENT_NOT_FOUND')
    );
  }

  // Only payer or payee can mark as completed
  const userId = req.user._id.toString();
  if (settlement.payer.userId.toString() !== userId && 
      settlement.payee.userId.toString() !== userId) {
    return res.status(HTTP_STATUS.FORBIDDEN).json(
      formatErrorResponse('Access denied', [], 'ACCESS_DENIED')
    );
  }

  await settlement.markAsCompleted({ method, transactionId, notes }, req.user._id);

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(settlement, SUCCESS_MESSAGES.SETTLEMENT_COMPLETED)
  );
});

module.exports = {
  createGroup,
  getUserGroups,
  getGroup,
  addGroupExpense,
  getGroupExpenses,
  getGroupBalances,
  createSettlement,
  completeSettlement
};
