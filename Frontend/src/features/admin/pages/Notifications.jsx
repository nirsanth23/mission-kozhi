import React from 'react';
import { AlertCircle, CheckCircle2, Info, Search, Trash2 } from 'lucide-react';

const NotificationsPage = () => {
  const allNotifications = [
    { id: 1, title: 'New Role Created', message: 'A new admin role was added successfully.', time: '10:30 AM', date: '16 Feb', type: 'success', read: false },
    { id: 2, title: 'Security Alert', message: 'Multiple failed login attempts were detected.', time: '09:45 AM', date: '16 Feb', type: 'alert', read: false },
    { id: 3, title: 'System Update', message: 'Admin portal will undergo maintenance at 11:00 PM tonight.', time: '08:00 AM', date: '16 Feb', type: 'info', read: true },
    { id: 4, title: 'Profile Update', message: 'Hospital profile details were updated successfully.', time: 'Yesterday', date: '15 Feb', type: 'info', read: true },
  ];

  return (
    <div className="flex h-full flex-col gap-6">
      <div className="flex shrink-0 items-center justify-between">
        <h1 className="text-[24px] font-bold tracking-tight text-gray-900">All Notifications</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search alerts..."
            className="w-64 rounded-xl border border-gray-100 bg-white py-2 pl-10 pr-4 text-[13px] shadow-sm outline-none"
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-[2rem] bg-white p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
        <div className="flex-1 overflow-y-auto pr-2">
          {allNotifications.map((notif) => (
            <div
              key={notif.id}
              className={`mb-3 flex items-center justify-between rounded-2xl border p-5 transition-all ${
                notif.read ? 'border-gray-100 bg-white' : 'border-blue-100 bg-blue-50/30 shadow-sm'
              }`}
            >
              <div className="flex items-center gap-5">
                <div
                  className={`rounded-xl p-3 ${
                    notif.type === 'success' ? 'bg-green-100 text-green-600' :
                    notif.type === 'alert' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
                  }`}
                >
                  {notif.type === 'success' ? <CheckCircle2 size={20} /> :
                   notif.type === 'alert' ? <AlertCircle size={20} /> : <Info size={20} />}
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <p className="text-[15px] font-bold text-gray-900">{notif.title}</p>
                    {!notif.read && <span className="h-2 w-2 rounded-full bg-[#4DA3D4]"></span>}
                  </div>
                  <p className="mt-0.5 text-[13px] text-gray-600">{notif.message}</p>
                  <p className="mt-2 text-[11px] font-medium text-gray-400">{notif.date} • {notif.time}</p>
                </div>
              </div>
              <button className="p-2 text-gray-300 transition-colors hover:text-red-500">
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;