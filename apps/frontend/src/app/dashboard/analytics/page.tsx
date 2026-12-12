import { BarChart3, TrendingUp, Users, Store, DollarSign } from 'lucide-react';
import { StatsCard } from '@/components/dashboard/stats-card';

const timeRange = ['Today', 'Yesterday', 'Last 7 Days', 'Last 30 Days'];

export default function AnalyticsPage() {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Analytics</h1>
        <div className="flex items-center space-x-2">
          {timeRange.map((range) => (
            <button
              key={range}
              className="px-3 py-1 text-sm border rounded-md hover:bg-slate-100"
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard title="Total Revenue" value="₹1.2L" change="+22% MoM" icon={<DollarSign className="h-5 w-5" />} />
        <StatsCard title="Total Orders" value="3,421" change="+18% MoM" icon={<BarChart3 className="h-5 w-5" />} />
        <StatsCard title="Active Shops" value="87" change="+3% MoM" icon={<Store className="h-5 w-5" />} />
        <StatsCard title="Verified Users" value="1,248" change="+12% MoM" icon={<Users className="h-5 w-5" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg border">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Orders Over Time</h3>
          <div className="h-64 flex items-end justify-center space-x-4">
            {[...Array(7)].map((_, i) => (
              <div key={i} className="flex flex-col items-center">
                <div className="w-8 bg-primary-200 rounded-t" style={{ height: `${30 + Math.random() * 70}px` }}></div>
                <span className="text-xs text-slate-500 mt-2">Day {i + 1}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Revenue by Shop</h3>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i}>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-slate-600">Shop {i + 1}</span>
                  <span className="text-sm font-medium">₹{1000 + i * 500}</span>
                </div>
                <div className="h-2 bg-slate-200 rounded">
                  <div 
                    className="h-full bg-primary-500 rounded" 
                    style={{ width: `${60 + i * 8}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg border">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Top Shops</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-slate-600">PrintPro</span>
              <span className="font-medium">₹42,500</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600">PrintHub</span>
              <span className="font-medium">₹28,300</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600">QuickPrint</span>
              <span className="font-medium">₹18,200</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Order Status Distribution</h3>
          <div className="space-y-2">
            {['Completed', 'Ready', 'Printing', 'Pending', 'Cancelled'].map((status) => (
              <div key={status} className="flex justify-between items-center">
                <span className="text-slate-600">{status}</span>
                <span className="font-medium">{Math.floor(Math.random() * 100) + 10}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">User Activity</h3>
          <div className="space-y-3">
            <div className="text-center">
              <span className="text-3xl font-bold text-slate-900">87%</span>
              <p className="text-xs text-slate-500">Weekly Active</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}