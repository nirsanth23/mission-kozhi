import React, { useState } from 'react';
import { 
  Download, 
  Plus, 
  AlertTriangle, 
  Syringe, 
  Pill, 
  Trash2, 
  Filter, 
  Eye, 
  Edit2, 
  MoreVertical 
} from 'lucide-react';
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';

export default function WasteManagement() {
  // Demo Data for Metric Cards
  const metrics = [
    { 
      id: 1, 
      type: 'INFECTIOUS', 
      amount: '142.5', 
      unit: 'kg', 
      severity: 'Critical', 
      severityBg: 'bg-red-100 text-red-600',
      lastLocation: 'Oncology',
      lastTime: '4m ago',
      icon: AlertTriangle,
      iconColor: 'text-red-500'
    },
    { 
      id: 2, 
      type: 'SHARPS', 
      amount: '28.0', 
      unit: 'kg', 
      severity: 'High', 
      severityBg: 'bg-orange-100 text-orange-600',
      lastLocation: 'Surgery',
      lastTime: '12m ago',
      icon: Syringe,
      iconColor: 'text-orange-500'
    },
    { 
      id: 3, 
      type: 'PHARMACEUTICAL', 
      amount: '12.4', 
      unit: 'kg', 
      severity: 'Moderate', 
      severityBg: 'bg-blue-100 text-blue-600',
      lastLocation: 'Pharmacy',
      lastTime: '1h ago',
      icon: Pill,
      iconColor: 'text-blue-500'
    },
    { 
      id: 4, 
      type: 'GENERAL', 
      amount: '310.2', 
      unit: 'kg', 
      severity: 'Standard', 
      severityBg: 'bg-slate-100 text-slate-600',
      lastLocation: 'Cafeteria',
      lastTime: '2m ago',
      icon: Trash2,
      iconColor: 'text-slate-500'
    },
  ];

  // Demo Data for Generation History Chart
  const chartData = [
    { name: 'JAN', value: 120 },
    { name: 'FEB', value: 160 },
    { name: 'MAR', value: 240 },
    { name: 'APR', value: 180 },
    { name: 'MAY', value: 310 },
    { name: 'JUN', value: 170 },
    { name: 'JUL', value: 280, isActive: true },
  ];

  // Demo Data for Recent Activity
  const recentActivity = [
    { id: 1, department: 'Oncology', type: 'Infectious', amount: '4.5 kg', user: 'Nurse J. Miller', time: '14:02 PM', userInitial: 'N' },
    { id: 2, department: 'Surgery (OR 3)', type: 'Sharps', amount: '1.2 kg', user: 'Tech A. Chen', time: '13:45 PM', userInitial: 'T' },
    { id: 3, department: 'Oncology', type: 'Infectious', amount: '4.5 kg', user: 'Nurse J. Miller', time: '14:02 PM', userInitial: 'N' },
  ];

  // Demo Data for Disposal Logs Table
  const [logs] = useState([
    { id: 1, timestamp: '2023-07-24 14:02', department: 'Oncology', category: 'Infectious', categoryColor: 'bg-red-500', quantity: '4.5 kg', collector: 'J. Miller', status: 'Collected' },
    { id: 2, timestamp: '2023-07-24 13:45', department: 'Surgery (OR 3)', category: 'Sharps', categoryColor: 'bg-orange-500', quantity: '1.2 kg', collector: 'A. Chen', status: 'Pending' },
    { id: 3, timestamp: '2023-07-24 14:02', department: 'Oncology', category: 'Infectious', categoryColor: 'bg-red-500', quantity: '4.5 kg', collector: 'J. Miller', status: 'Collected' },
    { id: 4, timestamp: '2023-07-24 13:12', department: 'Emergency', category: 'General', categoryColor: 'bg-slate-400', quantity: '12.0 kg', collector: 'S. Wright', status: 'Collected' },
    { id: 5, timestamp: '2023-07-24 14:02', department: 'Oncology', category: 'Infectious', categoryColor: 'bg-red-500', quantity: '4.5 kg', collector: 'J. Miller', status: 'Collected' },
    { id: 6, timestamp: '2023-07-24 13:45', department: 'Surgery (OR 3)', category: 'Sharps', categoryColor: 'bg-orange-500', quantity: '1.2 kg', collector: 'A. Chen', status: 'Pending' },
    { id: 7, timestamp: '2023-07-24 13:45', department: 'Surgery (OR 3)', category: 'Sharps', categoryColor: 'bg-orange-500', quantity: '1.2 kg', collector: 'A. Chen', status: 'Pending' },
  ]);

  const [timeRange, setTimeRange] = useState('Monthly');

  return (
    <section className="flex w-full flex-col gap-6 font-['Inter',sans-serif] p-6 overflow-y-auto">
      
      {/* ── Header ── */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium text-[#0F2E6B] tracking-tight">Waste Management Dashboard</h1>
          <p className="text-[13px] text-slate-500 font-medium">Real-time clinical waste monitoring and disposal tracking.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2.5 border border-slate-300 hover:border-slate-400 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer">
            <Download size={14} />
            <span>Export Report</span>
          </button>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer">
            <Plus size={14} />
            <span>Log New Disposal</span>
          </button>
        </div>
      </header>

      {/* ── Metric Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {metrics.map(metric => (
          <div key={metric.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
            <div className="flex items-start justify-between mb-4">
              <div className={`p-1 ${metric.iconColor}`}>
                <metric.icon size={20} strokeWidth={2} />
              </div>
              <span className={`px-2.5 py-1 text-[11px] font-bold rounded-full ${metric.severityBg}`}>
                {metric.severity}
              </span>
            </div>
            
            <div className="mb-4">
              <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">{metric.type}</p>
              <div className="flex items-baseline gap-1">
                <h3 className="text-3xl font-normal text-slate-800 tracking-tight">{metric.amount}</h3>
                <span className="text-[14px] font-semibold text-slate-500">{metric.unit}</span>
              </div>
            </div>

            <div className="text-[11px] font-medium text-slate-500">
              Last: {metric.lastLocation} - {metric.lastTime}
            </div>
          </div>
        ))}
      </div>

      {/* ── Middle Section: Chart & Recent Activity ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6">
        
        {/* Generation History Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-[12px] font-extrabold text-slate-600 uppercase tracking-wider">Generation History</h2>
              <p className="text-[12px] text-slate-400 font-medium mt-0.5">Total clinical waste volume (kg) by month</p>
            </div>
            <div className="flex bg-slate-100 rounded-lg p-0.5">
              {['Daily', 'Weekly', 'Monthly'].map(mode => (
                <button
                  key={mode}
                  onClick={() => setTimeRange(mode)}
                  className={`px-3 py-1.5 text-[12px] font-bold rounded-md transition ${
                    timeRange === mode
                      ? 'bg-white text-[#0F2E6B] shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 h-[220px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis 
                  dataKey="name" 
                  axisLine={true}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
                  dy={10}
                  stroke="#e2e8f0"
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value) => [`${value} kg`, 'Volume']}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={32}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.isActive ? '#0F2E6B' : '#cbd5e1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-[12px] font-extrabold text-slate-600 uppercase tracking-wider">Recent Activity</h2>
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              <span className="text-[10px] font-extrabold text-green-600 uppercase tracking-wider">Live</span>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto max-h-[300px]">
            {recentActivity.map((activity, idx) => (
              <div key={idx} className="p-4 border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition">
                <div className="flex justify-between items-start mb-2">
                  <p className="text-[13px] font-semibold text-slate-700">Disposal: {activity.department}</p>
                  <span className="text-[12px] font-medium text-slate-500">{activity.time}</span>
                </div>
                <div className="flex items-center gap-2 text-[12px] text-slate-500 mb-3">
                  <span>Type: {activity.type}</span>
                  <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                  <span className="text-red-500 font-semibold">{activity.amount}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-[10px] font-bold">
                    {activity.userInitial}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">Logged by {activity.user}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ── Bottom Section: Disposal Logs Table ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-8">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
          <h2 className="text-[12px] font-extrabold text-slate-600 uppercase tracking-wider">Disposal Logs Across Departments</h2>
          <button className="bg-white border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center gap-2 hover:bg-slate-50 transition">
            All Departments <Filter size={14} />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="px-6 py-4 text-[12px] font-medium text-slate-500">Timestamp</th>
                <th className="px-6 py-4 text-[12px] font-medium text-slate-500">Department</th>
                <th className="px-6 py-4 text-[12px] font-medium text-slate-500">Category</th>
                <th className="px-6 py-4 text-[12px] font-medium text-slate-500">Quantity</th>
                <th className="px-6 py-4 text-[12px] font-medium text-slate-500">Collector</th>
                <th className="px-6 py-4 text-[12px] font-medium text-slate-500">Status</th>
                <th className="px-6 py-4 text-[12px] font-medium text-slate-500 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 transition">
                  <td className="px-6 py-4 text-[12px] font-medium text-slate-600">
                    {row.timestamp}
                  </td>
                  <td className="px-6 py-4 text-[13px] font-bold text-slate-700">
                    {row.department}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${row.categoryColor}`}></div>
                      <span className="text-[12px] font-medium text-slate-600">{row.category}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-[13px] font-medium text-slate-700">
                    {row.quantity}
                  </td>
                  <td className="px-6 py-4 text-[13px] font-medium text-slate-600">
                    {row.collector}
                  </td>
                  <td className="px-6 py-4">
                    {row.status === 'Collected' ? (
                      <span className="inline-flex px-2 py-0.5 border border-green-200 text-green-600 text-[11px] font-bold rounded-md">
                        Collected
                      </span>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 border border-blue-200 text-blue-600 text-[11px] font-bold rounded-md bg-blue-50">
                        Pending
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-3 text-slate-400">
                      <button className="hover:text-[#0F2E6B] transition"><Eye size={15} /></button>
                      <button className="hover:text-[#0F2E6B] transition"><Edit2 size={15} /></button>
                      <button className="hover:text-red-500 transition"><Trash2 size={15} /></button>
                      <button className="hover:text-slate-600 transition"><MoreVertical size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      
    </section>
  );
}
