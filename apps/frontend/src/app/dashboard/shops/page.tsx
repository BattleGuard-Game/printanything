import { Plus, Search, Store, Package, MapPin, Phone, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';

const mockShops = [
  { id: 'shop_1', name: 'PrintPro', slug: 'printpro', logo: '🖼️', orders: 142, revenue: '₹42,500', location: 'Delhi', status: 'active' },
  { id: 'shop_2', name: 'PrintHub', slug: 'printhub', logo: '🖼️', orders: 98, revenue: '₹28,300', location: 'Mumbai', status: 'active' },
  { id: 'shop_3', name: 'QuickPrint', slug: 'quickprint', logo: '🖼️', orders: 76, revenue: '₹18,200', location: 'Bangalore', status: 'active' },
  { id: 'shop_4', name: 'FastCopy', slug: 'fastcopy', logo: '🖼️', orders: 54, revenue: '₹12,100', location: 'Hyderabad', status: 'inactive' },
];

export default function ShopsPage() {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Shops</h1>
        <button className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">
          <Plus className="h-4 w-4 mr-2" />
          Add Shop
        </button>
      </div>

      <div className="bg-white rounded-lg border">
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search shops..."
              className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
          {mockShops.map((shop) => (
            <div key={shop.id} className="border rounded-lg p-4 hover:shadow-sm">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center text-2xl">
                    {shop.logo}
                  </div>
                  <div>
                    <h3 className="font-medium text-slate-900">{shop.name}</h3>
                    <p className="text-sm text-slate-500">/{shop.slug}</p>
                  </div>
                </div>
                <span className={cn(
                  'px-2 py-1 rounded text-xs font-medium',
                  shop.status === 'active' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-slate-100 text-slate-800'
                )}>
                  {shop.status}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-slate-900">{shop.orders}</p>
                  <p className="text-xs text-slate-500">Orders</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">₹{shop.revenue}</p>
                  <p className="text-xs text-slate-500">Revenue</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{shop.location}</p>
                  <p className="text-xs text-slate-500">Location</p>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 flex space-x-4">
                <button className="text-primary-600 hover:text-primary-900 text-sm">View Details</button>
                <button className="text-slate-600 hover:text-slate-900 text-sm">Edit</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}