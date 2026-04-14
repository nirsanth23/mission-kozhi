import React from 'react';
import { Link } from 'react-router-dom';

function AdminDashboard() {
  return (
    <section className="mx-auto w-full max-w-[1200px] rounded-[24px] border border-[#e7e9ee] bg-white p-10 shadow-[0_10px_30px_rgba(17,24,39,0.06)]">
      <h1 className="text-[42px] font-extrabold text-[#121418]">Admin Dashboard</h1>
      <p className="mt-3 text-[24px] text-[#656c78]">This module is isolated from the doctor portal.</p>
      <Link
        to="/admin/settings"
        className="mt-6 inline-flex rounded-xl bg-[#57b6e6] px-6 py-3 text-[20px] font-semibold text-white transition hover:bg-[#44a7da]"
      >
        Open Settings
      </Link>
    </section>
  );
}

export default AdminDashboard;
