import React from 'react';
import {
  Bell,
  Building2,
  CalendarCheck2,
  Clock3,
  DatabaseBackup,
  Filter,
  Lock,
  Settings2,
  UserCog,
  FlaskConical,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const settingCards = [
  {
    title: 'Hospital Profile',
    description: 'Update hospital details, logo, address, contact info',
    icon: Building2,
    to: '/admin/settings/hospital-profile',
  },
  {
    title: 'Role Management',
    description: 'Manage users, assign roles, and set permissions',
    icon: UserCog,
    to: '/admin/settings/role-management',
  },
  {
    title: 'Department & Lab settings',
    description: 'Configure departments, test units, labs',
    icon: Filter,
    to: '/admin/settings/department-lab',
  },
  {
    title: 'Doctor Duty & Fee Settings',
    description: 'Set Doctor schedule and consultation fee for appointments',
    icon: CalendarCheck2,
    to: '/admin/settings/doctordutyfee',
  },
  {
    title: 'Service & Lab Pricing',
    description: 'Configure service charges for Lab, ward, scans, procedures',
    icon: Settings2,
    to: '/admin/settings/servicelabpricing',
  },
  {
    title: 'Lab Test Management',
    description: 'Configure lab test codes, sample types, parameters, and normal reference ranges',
    icon: FlaskConical,
    to: '/admin/settings/lab-tests',
  },
  {
    title: 'Duty Schedule',
    description: 'Set work hours, shifts for support staffs',
    icon: Clock3,
    to: '/admin/settings/dutyschedule',
  },

  {
    title: 'Notifications & Alerts',
    description: 'Update alert channels, contact rules, escalation flow',
    icon: Bell,
  },
  {
    title: 'Security Settings',
    description: 'Manage passwords and security rules',
    icon: Lock,
    to: '/admin/settings/security',
  },
  {
    title: 'Data & Backup Settings',
    description: 'Manage backups',
    icon: DatabaseBackup,
  },
];

function AdminSettings() {
  const navigate = useNavigate();

  return (
    <section className="flex h-full w-full flex-col overflow-hidden">
      <header className="mb-3 shrink-0">
        <h1 className="text-2xl font-bold leading-tight tracking-tight text-[#121418]">Settings</h1>
        <p className="mt-1 text-[14px] font-medium text-[#8a8f99]">
          Manage system-wide preferences, roles, and configurations.
        </p>
      </header>

      <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {settingCards.map((item) => (
          <button
            key={item.title}
            type="button"
            onClick={() => item.to && navigate(item.to)}
            className="min-h-[126px] rounded-[20px] border border-[#ebedf1] bg-white px-5 py-4 text-left shadow-[0_8px_24px_rgba(24,39,75,0.08)] transition hover:-translate-y-0.5 hover:border-[#57b6e6]/40"
          >
            <div className="mb-2 flex items-center gap-2.5">
              <item.icon size={22} className="text-[#57b6e6]" />
              <h2 className="text-[17px] font-semibold leading-tight text-[#161a22]">{item.title}</h2>
            </div>
            <p className="max-w-[95%] text-[15px] leading-snug text-[#2c313a]">{item.description}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

export default AdminSettings;
