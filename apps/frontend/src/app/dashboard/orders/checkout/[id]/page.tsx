import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Send, Check } from 'lucide-react';

export default function CheckoutVerifyPage() {
  const params = useParams();
  const orderId = params.id as string;
  const router = useRouter();
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [loading, setLoading] = useState(false);

  const sendOtp = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      
      if (response.ok) {
        setOtpSent(true);
      }
    } catch (error) {
      console.error('Error sending OTP:', error);
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, otp }),
      });
      
      if (response.ok) {
        setOtpVerified(true);
        router.push(`/dashboard/orders/${orderId}`);
      }
    } catch (error) {
      console.error('Error verifying OTP:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!otpSent) {
    return (
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-6">Order #{orderId}</h1>
        <div className="bg-white p-6 rounded-lg border max-w-md">
          <h3 className="text-lg font-semibold mb-4">Ready for Pickup</h3>
          <p className="text-slate-600 mb-6">
            A 6-digit OTP has been sent to your email/phone for verification.
          </p>
          <button
            onClick={sendOtp}
            disabled={loading}
            className="inline-flex items-center justify-center w-full px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
          >
            {loading ? 'Sending...' : 'Send OTP'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-slate-900 mb-6">Verify Order #{orderId}</h1>
      <div className="bg-white p-6 rounded-lg border max-w-md">
        <h3 className="text-lg font-semibold mb-4">Enter OTP</h3>
        <input
          type="text"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          className="w-full px-4 py-2 border rounded-md mb-4 focus:outline-none focus:ring-2 focus:ring-primary-500"
          placeholder="6-digit OTP"
          maxLength={6}
        />
        <button
          onClick={verifyOtp}
          disabled={loading || otp.length !== 6}
          className="inline-flex items-center justify-center w-full px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
        >
          {loading ? 'Verifying...' : 'Verify OTP'}
        </button>
      </div>
    </div>
  );
}