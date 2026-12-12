import { Resend } from 'resend';

// In Cloudflare Workers, API keys are typically set as secrets via wrangler
// This approach uses the KV namespace for storing runtime configuration
const apiKey: string | undefined = (globalThis as any).RESEND_API_KEY || process.env.RESEND_API_KEY;

if (!apiKey) {
  console.warn('RESEND_API_KEY not configured. OTP emails will not be sent.');
}

export const resend = apiKey ? new Resend(apiKey) : null;

// OTP email templates
export const OTP_EMAIL_TEMPLATE = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Verification Code</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      background-color: #f5f5f5;
      margin: 0;
      padding: 20px;
    }
    .container {
      max-width: 480px;
      margin: 0 auto;
      background: white;
      border-radius: 8px;
      padding: 32px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    .logo {
      text-align: center;
      margin-bottom: 24px;
    }
    .logo img {
      height: 40px;
      width: auto;
    }
    .title {
      font-size: 24px;
      font-weight: 600;
      color: #1a1a1a;
      text-align: center;
      margin-bottom: 24px;
    }
    .code {
      font-size: 32px;
      font-weight: 700;
      color: #2563eb;
      text-align: center;
      margin: 32px 0;
      letter-spacing: 4px;
      background: #f0f9ff;
      padding: 24px;
      border-radius: 8px;
    }
    .instructions {
      font-size: 14px;
      color: #666;
      text-align: center;
      margin-bottom: 24px;
    }
    .footer {
      font-size: 12px;
      color: #999;
      text-align: center;
      margin-top: 32px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">
      <h1>Print SaaS</h1>
    </div>
    <div class="title">Your Verification Code</div>
    <div class="code">{{otp}}</div>
    <div class="instructions">
      Enter this code to verify your email and access your account.<br/>
      This code expires in 10 minutes.
    </div>
    <div class="footer">
      If you didn't request this code, please ignore this email.
    </div>
  </div>
</body>
</html>
`;

export async function sendOtpEmail(to: string, otp: string, shopName?: string) {
  if (!resend) {
    console.warn('Resend not configured, skipping email send');
    return { success: true, message: 'Email service not configured (simulated)' };
  }

  const subject = `${shopName ? `${shopName} - ` : ''}Your Verification Code`;

  const html = OTP_EMAIL_TEMPLATE.replace('{{otp}}', otp);

  const { data, error } = await resend.emails.send({
    from: 'Print SaaS <onboarding@resend.dev>',
    to,
    subject,
    html,
  });

  if (error) {
    console.error('Failed to send OTP email:', error);
    return { success: false, error: error.message };
  }

  return { success: true, data };
}