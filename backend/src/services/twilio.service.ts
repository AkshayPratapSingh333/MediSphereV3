import twilio from 'twilio';

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.TWILIO_PHONE_NO || '+12675087778';

const client = twilio(accountSid, authToken);

export async function sendWelcomeSMS(to: string) {
  try {
    const message = await client.messages.create({
      body: 'Welcome to MediSphere! Your account has been created successfully.',
      from: twilioPhone,
      to,
    });
    return message.sid;
  } catch (error) {
    console.error('Twilio SMS error:', error);
    throw new Error('Failed to send SMS');
  }
}
