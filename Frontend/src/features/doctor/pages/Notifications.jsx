import React from 'react';
import { CheckCircle2, AlertCircle, Info, Trash2, Search } from 'lucide-react';

const NotificationsPage = () => {
  const allNotifications = [];

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex justify-between items-center shrink-0">
        <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">All Notifications</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input 
            type="text" 
            placeholder="Search alerts..." 
            className="bg-white border border-gray-100 rounded-xl pl-10 pr-4 py-2 text-[13px] outline-none shadow-sm w-64"
          />
        </div>
      </div>

      <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col flex-1 min-h-0">
        <div className="overflow-y-auto flex-1 pr-2">
          {allNotifications.length === 0 ? (
            <p className="text-[13px] text-gray-500 p-4">No notifications yet.</p>
          ) : (
            allNotifications.map((notif) => (
              <div 
                key={notif.id} 
                className={`p-5 mb-3 rounded-2xl border flex items-center justify-between transition-all ${
                  notif.read ? 'bg-white border-gray-100' : 'bg-blue-50/30 border-blue-100 shadow-sm'
                }`}
              >
                <div className="flex gap-5 items-center">
                  <div className={`p-3 rounded-xl ${
                    notif.type === 'success' ? 'bg-green-100 text-green-600' : 
                    notif.type === 'alert' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
                  }`}>
                    {notif.type === 'success' ? <CheckCircle2 size={20} /> : 
                     notif.type === 'alert' ? <AlertCircle size={20} /> : <Info size={20} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-3">
                      <p className="font-bold text-[15px] text-gray-900">{notif.title}</p>
                      {!notif.read && <span className="w-2 h-2 bg-[#4DA3D4] rounded-full"></span>}
                    </div>
                    <p className="text-[13px] text-gray-600 mt-0.5">{notif.message}</p>
                    <p className="text-[11px] text-gray-400 mt-2 font-medium">{notif.date} • {notif.time}</p>
                  </div>
                </div>
                <button className="text-gray-300 hover:text-red-500 transition-colors p-2">
                  <Trash2 size={18} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;
