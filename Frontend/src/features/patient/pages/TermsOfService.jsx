import React from 'react';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 p-6 md:p-12 lg:p-24">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-[0_20px_40px_-15px_rgba(10,30,86,0.05)] border border-slate-200/60 p-8 md:p-12">
        <Link to="/patient/register" className="inline-flex items-center gap-2 text-sky-600 hover:text-sky-700 font-semibold text-sm mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Registration
        </Link>
        
        <div className="flex items-center gap-4 mb-8">
          <div className="p-4 bg-sky-50 rounded-2xl text-sky-600">
            <FileText className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-[#0a1e56]">Terms of Service</h1>
            <p className="text-slate-500 font-medium mt-1">Last updated: {new Date().toLocaleDateString()}</p>
          </div>
        </div>

        <div className="space-y-8 text-slate-600 leading-relaxed text-sm md:text-base">
          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">1. Acceptance of Terms</h2>
            <p>By accessing and using the Healing Nest Care platform, you accept and agree to be bound by the terms and provision of this agreement. This is a simulated environment for demonstration purposes, ensuring user accessibility and ease of use.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">2. Description of Service</h2>
            <p>Healing Nest Care provides a patient management portal allowing users to manage health records, appointments, and view billing information securely. All services are provided "as is" without warranty of continuous operation.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">3. User Conduct</h2>
            <p>Users must not upload malicious files, provide false identity information, or attempt to breach the system's security parameters. All activity is securely logged and monitored for the safety of our patients and administrative staff.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">4. Limitation of Liability</h2>
            <p>Under no circumstances shall Healing Nest Care or its affiliates be liable for any direct, indirect, incidental, special, or consequential damages that result from the use of, or the inability to use, the platform and its related services.</p>
          </section>
          
          <div className="mt-12 p-6 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-4">
            <ShieldCheck className="w-6 h-6 text-emerald-500 flex-shrink-0" />
            <p className="text-sm font-medium text-slate-500">This is a standardized dummy Terms of Service page for demonstration purposes. No real legal binding is established.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
