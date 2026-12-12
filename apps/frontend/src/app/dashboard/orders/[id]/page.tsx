import { useParams, useRouter } from 'next/navigation';
import { Clock, Printer, CheckCircle, Package } from 'lucide-react';
import { cn } from '@/lib/utils';

const mockOrder = {
  id: 'ORD-001',
  shop: { name: 'PrintPro', slug: 'printpro', location: 'Delhi' },
  customer: 'Raj K.',
  status: 'ready',
  printStatus: 'printed',
  price: 180,
  pageCount: 10,
  copies: 2,
  colorMode: 'color',
  pickupPin: 'ABC123',
  createdAt: '2024-01-15 14:30',
  completedAt: '2024-01-15 15:00',
};

const statusConfig = {
  pending: { label: 'Pending', icon: Clock, color: 'amber' },
  confirmed: { label: 'Confirmed', icon: CheckCircle, color: 'blue' },
  printing: { label: 'Printing', icon: Printer, color: 'purple' },
  printed: { label: 'Printed', icon: Printer, color: 'green' },
  ready: { label: 'Ready', icon: CheckCircle, color: 'green' },
  picked_up: { label: 'Picked Up', icon: CheckCircle, color: 'green' },
  cancelled: { label: 'Cancelled', icon: Clock, color: 'red' },
};

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params.id as string;
  const router = useRouter();

  // In real app, would fetch order from API
  const order = mockOrder;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Order #{orderId}</h1>
        <button
          onClick={() => router.back()}
          className="text-primary-600 hover:text-primary-900"
        >
          ← Back to Orders
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Order Details</h3>
          <div className="space-y-4">
            <div className="flex justify-between">
              <span className="text-slate-600">Status</span>
              <span className={cn(
                'px-2 py-1 rounded text-xs font-medium',
                `bg-${statusConfig[order.status as keyof typeof statusConfig].color}-100`,
                `text-${statusConfig[order.status as keyof typeof statusConfig].color}-800`
              )}>
                {statusConfig[order.status as keyof typeof statusConfig].label}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Shop</span>
              <span className="font-medium text-slate-900">{order.shop.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Price</span>
              <span className="font-medium text-slate-900">₹{order.price}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Pages</span>
              <span className="font-medium text-slate-900">{order.pageCount} × {order.copies}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Color Mode</span>
              <span className="font-medium text-slate-900 capitalize">{order.colorMode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Pickup PIN</span>
              <span className="font-medium text-slate-900 bg-slate-100 px-2 py-1 rounded">{order.pickupPin}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Verification</h3>
          <p className="text-slate-600 mb-4">
            Enter your pickup PIN to verify order ready for collection.
          </p>
          <div className="flex space-x-2">
            <input
              type="text"
              className="flex-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Enter PIN"
              maxLength={6}
            />
            <button className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">
              Verify
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}