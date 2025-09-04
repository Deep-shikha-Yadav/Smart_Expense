const { emailTemplates } = require('../config/email');

const sendWelcomeEmail = async (userEmail, userName) => {
  try {
    return await emailTemplates.welcome(userEmail, userName);
  } catch (error) {
    console.error('Welcome email error:', error.message);
    throw new Error('Failed to send welcome email');
  }
};

const sendPasswordResetEmail = async (userEmail, userName, resetToken) => {
  try {
    return await emailTemplates.passwordReset(userEmail, userName, resetToken);
  } catch (error) {
    console.error('Password reset email error:', error.message);
    throw new Error('Failed to send password reset email');
  }
};

const sendBudgetAlertEmail = async (userEmail, userName, alertData) => {
  try {
    return await emailTemplates.budgetAlert(userEmail, userName, alertData);
  } catch (error) {
    console.error('Budget alert email error:', error.message);
    throw new Error('Failed to send budget alert email');
  }
};

const sendGroupInvitationEmail = async (inviteeEmail, inviterName, groupName, inviteToken) => {
  try {
    return await emailTemplates.groupInvitation(inviteeEmail, inviterName, groupName, inviteToken);
  } catch (error) {
    console.error('Group invitation email error:', error.message);
    throw new Error('Failed to send group invitation email');
  }
};

module.exports = {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendBudgetAlertEmail,
  sendGroupInvitationEmail
};
