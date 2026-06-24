import React from 'react';
import { ArrowLeft, Shield, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function PrivacyPolicy() {
  const navigate = useNavigate();

  const handleBack = (e) => {
    e.preventDefault();
    // Try to close the tab if it was opened via target="_blank"
    window.close();
    // Fallback if the browser prevents window.close() 
    setTimeout(() => {
      if (window.history.length > 1) {
        navigate(-1);
      } else {
        navigate('/patient/register');
      }
    }, 150);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 p-6 md:p-12 lg:p-24">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-[0_20px_40px_-15px_rgba(10,30,86,0.05)] border border-slate-200/60 p-8 md:p-12">
        <button 
          onClick={handleBack} 
          className="inline-flex items-center gap-2 text-sky-600 hover:text-sky-700 font-semibold text-sm mb-8 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Registration
        </button>
        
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
            <p className="mb-4">This privacy policy ("policy") will help you understand how Healing Nest Care ("us", "we", "our") uses and protects the data you provide to us when you visit and use our patient portal ("website", "service").</p>
            <p>We reserve the right to change this policy at any given time, of which you will be promptly updated. If you want to make sure that you are up to date with the latest changes, we advise you to frequently visit this page.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">What User Data We Collect</h2>
            <p className="mb-2">When you visit the website, we may collect the following data:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Your IP address.</li>
              <li>Your contact information and email address.</li>
              <li>Other information such as interests and preferences.</li>
              <li>Data profile regarding your online behavior on our website.</li>
              <li>Medical and clinical history necessary for hospital services.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">Why We Collect Your Data</h2>
            <p className="mb-2">We are collecting your data for several reasons:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>To better understand your healthcare needs.</li>
              <li>To improve our medical services and patient care products.</li>
              <li>To send you promotional emails containing the information we think you will find interesting.</li>
              <li>To contact you to fill out surveys and participate in other types of clinical research.</li>
              <li>To customize our website according to your online behavior and personal preferences.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">Safeguarding and Securing the Data</h2>
            <p>Healing Nest Care is committed to securing your data and keeping it confidential. Healing Nest Care has done all in its power to prevent data theft, unauthorized access, and disclosure by implementing the latest technologies and software, which help us safeguard all the information we collect online.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">Our Cookie Policy</h2>
            <p className="mb-4">Once you agree to allow our website to use cookies, you also agree to use the data it collects regarding your online behavior (analyze web traffic, web pages you visit and spend the most time on).</p>
            <p className="mb-4">The data we collect by using cookies is used to customize our website to your needs. After we use the data for statistical analysis, the data is completely removed from our systems.</p>
            <p className="mb-4">Please note that cookies don't allow us to gain control of your computer in any way. They are strictly used to monitor which pages you find useful and which you do not so that we can provide a better experience for you.</p>
            <p>If you want to disable cookies, you can do it by accessing the settings of your internet browser. You can visit internetcookies.com, which contains comprehensive information on how to do this on a wide variety of browsers and devices.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">Links to Other Websites</h2>
            <p>Our website contains links that lead to other websites. If you click on these links Healing Nest Care is not held responsible for your data and privacy protection. Visiting those websites is not governed by this privacy policy agreement. Make sure to read the privacy policy documentation of the website you go to from our website.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">Restricting the Collection of your Personal Data</h2>
            <p className="mb-4">At some point, you might wish to restrict the use and collection of your personal data. You can achieve this by doing the following:</p>
            <p className="mb-4">When you are filling the forms on the website, make sure to check if there is a box which you can leave unchecked, if you don't want to disclose your personal information.</p>
            <p className="mb-4">If you have already agreed to share your information with us, feel free to contact us via email and we will be more than happy to change this for you.</p>
            <p>Healing Nest Care will not lease, sell or distribute your personal information to any third parties, unless we have your permission. We might do so if the law forces us. Your personal information will be used when we need to send you promotional materials if you agree to this privacy policy.</p>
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
