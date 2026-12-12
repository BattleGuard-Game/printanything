import { Save, Database, Shield, Bell, Globe, Palette } from 'lucide-react';
import { cn } from '@/lib/utils';

const settingGroups = [
  {
    title: 'System',
    icon: Database,
    settings: [
      { label: 'API Endpoints', value: 'https://printanything.omnighost.workers.dev', editable: true },
      { label: 'Database Status', value: 'Connected', editable: false },
      { label: 'Last Backup', value: '2024-01-15 02:00', editable: false },
    ],
  },
  {
    title: 'Security',
    icon: Shield,
    settings: [
      { label: 'Two-Factor Auth', value: 'Enabled', editable: true },
      { label: 'Session Timeout', value: '24 hours', editable: true },
      { label: 'IP Whitelist', value: 'Disabled', editable: true },
    ],
  },
  {
    title: 'Notifications',
    icon: Bell,
    settings: [
      { label: 'Order Updates', value: 'Email & SMS', editable: true },
      { label: 'Daily Reports', value: 'Email', editable: true },
      { label: 'System Alerts', value: 'Email', editable: true },
    ],
  },
];

export default function SettingsPage() {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Settings</h1>
        <button className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">
          <Save className="h-4 w-4 mr-2" />
          Save Changes
        </button>
      </div>

      <div className="space-y-6">
        {settingGroups.map((group) => (
          <div key={group.title} className="bg-white rounded-lg border">
            <div className="p-4 border-b">
              <div className="flex items-center">
                <group.icon className="h-5 w-5 text-primary-600 mr-2" />
                <h2 className="text-lg font-semibold text-slate-900">{group.title}</h2>
              </div>
            </div>
            <div className="p-4">
              <div className="space-y-4">
                {group.settings.map((setting) => (
                  <div key={setting.label} className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-slate-900">{setting.label}</p>
                      <p className="text-sm text-slate-500">{setting.value}</p>
                    </div>
                    {setting.editable ? (
                      <select className="border rounded-md px-3 py-1">
                        <option selected>{setting.value}</option>
                        <option>Option 1</option>
                        <option>Option 2</option>
                      </select>
                    ) : (
                      <span className="text-slate-400 text-sm">—</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Branding</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Logo</label>
            <button className="w-full border-2 border-dashed rounded-md p-4 text-slate-400 hover:text-primary-600">
              Upload Logo
            </button>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Favicon</label>
            <button className="w-full border-2 border-dashed rounded-md p-4 text-slate-400 hover:text-primary-600">
              Upload Favicon
            </button>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Primary Color</label>
            <input type="color" defaultValue="#0ea5e9" className="w-full h-10 rounded-md border" />
          </div>
        </div>
      </div>
    </div>
  );
}