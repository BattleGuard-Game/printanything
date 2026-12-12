import { UserButton } from '@clerk/nextjs';
import { Bell } from 'lucide-react';

export function Header() {
  return (
    <header className="flex justify-between items-center h-16 bg-white border-b px-4 md:px-6">
      <div className="flex items-center">
        <h1 className="text-2xl font-bold text-slate-900">Print SaaS Dashboard</h1>
      </div>
      <div className="flex items-center space-x-4">
        <button className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200">
          <Bell className="h-5 w-5" />
        </button>
        <UserButton afterSignOutUrl="/" />
      </div>
    </header>
  );
}