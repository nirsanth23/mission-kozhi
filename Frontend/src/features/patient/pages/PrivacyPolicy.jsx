import React from 'react';
import { ArrowLeft, Shield, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 p-6 md:p-12 lg:p-24">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-[0_20px_40px_-15px_rgba(10,30,86,0.05)] border border-slate-200/60 p-8 md:p-12">
        <Link to="/patient/register" className="inline-flex items-center gap-2 text-sky-600 hover:text-sky-700 font-semibold text-sm mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Registration
        </Link>
        
        <div className="flex items-center gap-4 mb-8">
          <div className="p-4 bg-emerald-50 rounded-2xl text-emerald-600">
            <Shield className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-[#0a1e56]">Patient Privacy Policy</h1>
            <p className="text-slate-500 font-medium mt-1">Last updated: {new Date().toLocaleDateString()}</p>
          </div>
        </div>

        <div className="space-y-8 text-slate-600 leading-relaxed text-sm md:text-base">
          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">1. Information We Collect</h2>
            <p>We collect information you provide directly to us, including your full name, NIC, email address, phone number, gender, date of birth, and home address. We may also collect medical history when applicable to improve our clinical services.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">2. How We Use Your Information</h2>
            <ul className="list-disc pl-5 space-y-2 mt-2">
              <li>To provide, maintain, and securely improve our patient services.</li>
              <li>To securely manage your clinical records and facilitate doctor appointments.</li>
              <li>To communicate with you regarding system updates, security alerts, and support messages.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">3. Data Security and Compliance</h2>
            <p>We implement strict security measures to protect your personal information from unauthorized access. Although this is a demonstration environment, we conceptually prioritize AES-256 encryption and secure transmission protocols (TLS/SSL) for all sensitive health data.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">4. Sharing of Information</h2>
            <p>Your medical and personal information is strictly confidential. We do not sell, rent, or share your data with third parties for commercial purposes without your explicit consent, except where required by law enforcement or regulatory agencies.</p>
          </section>

          <div className="mt-12 p-6 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-4">
            <Lock className="w-6 h-6 text-sky-500 flex-shrink-0" />
            <p className="text-sm font-medium text-slate-500">This is a standardized dummy Privacy Policy page for demonstration purposes. No real personal or health data is commercially processed.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
