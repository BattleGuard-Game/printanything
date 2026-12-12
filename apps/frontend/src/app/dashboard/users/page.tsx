import { Plus, Search, User, Shield, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';

const mockUsers = [
  { id: 'usr_1', email: 'admin@print.saas', name: 'Admin User', role: 'SUPER_ADMIN', shopName: 'N/A', createdAt: '2024-01-01' },
  { id: 'usr_2', email: 'john@printpro.com', name: 'John Doe', role: 'SHOP_OWNER', shopName: 'PrintPro', createdAt: '2024-01-10' },
  { id: 'usr_3', email: 'jane@printhub.io', name: 'Jane Smith', role: 'SHOP_OWNER', shopName: 'PrintHub', createdAt: '2024-01-12' },
  { id: 'usr_4', email: 'support@print.saas', name: 'Support Team', role: 'SUPER_ADMIN', shopName: 'N/A', createdAt: '2024-01-05' },
];

export default function UsersPage() {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Users</h1>
        <button className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">
          <Plus className="h-4 w-4 mr-2" />
          Add User
        </button>
      </div>

      <div className="bg-white rounded-lg border">
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search users..."
              className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>
        
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">User</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Shop</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Created</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {mockUsers.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                      <User className="h-5 w-5 text-primary-600" />
                    </div>
                    <div className="ml-4">
                      <div className="font-medium text-slate-900">{user.name}</div>
                      <div className="text-sm text-slate-500">{user.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={cn(
                    'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                    user.role === 'SUPER_ADMIN' 
                      ? 'bg-purple-100 text-purple-800' 
                      : 'bg-blue-100 text-blue-800'
                  )}>
                    {user.role === 'SUPER_ADMIN' ? (
                      <>
                        <Shield className="h-3 w-3 mr-1" />
                        Admin
                      </>
                    ) : (
                      <>
                        <MapPin className="h-3 w-3 mr-1" />
                        Shop Owner
                      </>
                    )}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-slate-600">
                  {user.shopName}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-slate-500">
                  {user.createdAt}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <button className="text-primary-600 hover:text-primary-900 text-sm">
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}