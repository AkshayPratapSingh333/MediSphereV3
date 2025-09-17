import sgMail from '@sendgrid/mail';
sgMail.setApiKey(process.env.SENDGRID_API_KEY || '');
export const sendNotification = async (userId: string, notification: {
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
}) => {
  // TODO: Implement notification sending logic
  // This could integrate with push notifications, email, SMS, etc.
  console.log(`Sending notification to user ${userId}:`, notification)
  return { success: true, notificationId: Date.now().toString() }
}

export const sendSMS = async (phoneNumber: string, message: string) => {
  // TODO: Implement SMS sending logic
  // This could integrate with Twilio, AWS SNS, etc.
  console.log(`Sending SMS to ${phoneNumber}: ${message}`)
  return { success: true, messageId: Date.now().toString() }
}

export const sendEmail = async (email: string, subject: string, content: string) => {
  try {
    const msg = {
      to: email,
      from: 'no-reply@medisphere.com', // Use a verified sender
      subject,
      text: content,
      html: `<p>${content}</p>`
    };
    const response = await sgMail.send(msg);
    return { success: true, messageId: response[0]?.headers['x-message-id'] || Date.now().toString() };
  } catch (error: any) {
    console.error('SendGrid error:', error);
    return { success: false, error: error.message };
  }
}
