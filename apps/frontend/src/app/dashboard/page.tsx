import { LayoutDashboard, Users, Store, Package, BarChart3 } from 'lucide-react';
import { StatsCard } from '@/components/dashboard/stats-card';

// Mock stats - in real app these would come from API
const stats = [
  { title: 'Total Users', value: '1,248', change: '+12% this month', icon: <Users className="h-5 w-5" /> },
  { title: 'Total Shops', value: '87', change: '+3% this month', icon: <Store className="h-5 w-5" /> },
  { title: 'Total Orders', value: '3,421', change: '+18% this month', icon: <Package className="h-5 w-5" /> },
  { title: 'Revenue', value: '₹1.2L', change: '+22% this month', icon: <BarChart3 className="h-5 w-5" /> },
];

export default function OverviewPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold text-slate-900 mb-6">Overview</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <StatsCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            change={stat.change}
            icon={stat.icon}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg border">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Orders</h3>
          <div className="space-y-3">
            <div className="border-b pb-3 last:border-b-0 last:pb-0">
              <p className="font-medium text-slate-900">Order #ORD-001</p>
              <p className="text-sm text-slate-500">Shop: PrintPro - Delhi</p>
              <p className="text-xs text-slate-400">2024-01-15 14:30</p>
            </div>
            <div className="border-b pb-3 last:border-b-0 last:pb-0">
              <p className="font-medium text-slate-900">Order #ORD-002</p>
              <p className="text-sm text-slate-500">Shop: PrintHub - Mumbai</p>
              <p className="text-xs text-slate-400">2024-01-15 11:15</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Top Shops</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-slate-600">PrintPro</span>
              <span className="font-medium text-slate-900">142 orders</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600">PrintHub</span>
              <span className="font-medium text-slate-900">98 orders</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600">QuickPrint</span>
              <span className="font-medium text-slate-900">76 orders</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}