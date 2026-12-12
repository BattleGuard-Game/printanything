import { Plus, Search, Package, Clock, CheckCircle, X, Printer } from 'lucide-react';
import { cn } from '@/lib/utils';

const mockOrders = [
  { id: 'ORD-001', shop: 'PrintPro', customer: 'Raj K.', status: 'printing', price: '₹180', createdAt: '2024-01-15 14:30' },
  { id: 'ORD-002', shop: 'PrintHub', customer: 'Priya M.', status: 'ready', price: '₹245', createdAt: '2024-01-15 11:15' },
  { id: 'ORD-003', shop: 'QuickPrint', customer: 'Amit S.', status: 'pending', price: '₹95', createdAt: '2024-01-15 09:45' },
  { id: 'ORD-004', shop: 'PrintPro', customer: 'Sneha R.', status: 'completed', price: '₹320', createdAt: '2024-01-15 08:20' },
  { id: 'ORD-005', shop: 'FastCopy', customer: 'Mike T.', status: 'cancelled', price: '₹150', createdAt: '2024-01-14 16:40' },
];

const statusConfig = {
  pending: { label: 'Pending', icon: Clock, color: 'amber' },
  printing: { label: 'Printing', icon: Printer, color: 'purple' },
  ready: { label: 'Ready', icon: CheckCircle, color: 'green' },
  completed: { label: 'Completed', icon: CheckCircle, color: 'green' },
  cancelled: { label: 'Cancelled', icon: X, color: 'red' },
};

export default function OrdersPage() {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Orders</h1>
        <button className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">
          <Plus className="h-4 w-4 mr-2" />
          New Order
        </button>
      </div>

      <div className="bg-white rounded-lg border">
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search orders..."
              className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Order ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Shop</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Customer</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Price</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Created</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {mockOrders.map((order) => {
              const StatusIcon = statusConfig[order.status as keyof typeof statusConfig].icon;
              return (
                <tr key={order.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-900">
                    {order.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-600">
                    {order.shop}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-medium text-slate-900">{order.customer}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={cn(
                      'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                      `bg-${statusConfig[order.status as keyof typeof statusConfig].color}-100`,
                      `text-${statusConfig[order.status as keyof typeof statusConfig].color}-800`
                    )}>
                      <StatusIcon className="h-3 w-3 mr-1" />
                      {statusConfig[order.status as keyof typeof statusConfig].label}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-900">
                    {order.price}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-500">
                    {order.createdAt}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <button className="text-primary-600 hover:text-primary-900 text-sm">
                      View
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}