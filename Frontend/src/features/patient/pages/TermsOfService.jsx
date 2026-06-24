import React from 'react';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function TermsOfService() {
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
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">1. Introduction</h2>
            <p>Welcome to Healing Nest Care. These terms and conditions outline the rules and regulations for the use of Healing Nest Care's Website and Patient Portal.</p>
            <p className="mt-2">By accessing this website, we assume you accept these terms and conditions. Do not continue to use Healing Nest Care if you do not agree to take all of the terms and conditions stated on this page.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">2. Intellectual Property Rights</h2>
            <p>Other than the content you own, under these Terms, Healing Nest Care and/or its licensors own all the intellectual property rights and materials contained in this Website. You are granted limited license only for purposes of viewing the material contained on this Website and utilizing our patient services.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">3. Restrictions</h2>
            <p className="mb-2">You are specifically restricted from all of the following:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Publishing any Website material in any other media without prior consent.</li>
              <li>Selling, sublicensing, and/or otherwise commercializing any Website material.</li>
              <li>Publicly performing and/or showing any Website material.</li>
              <li>Using this Website in any way that is or may be damaging to this Website or our hospital operations.</li>
              <li>Using this Website in any way that impacts user access to this Website.</li>
              <li>Engaging in any data mining, data harvesting, data extracting, or any other similar activity in relation to this Website.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">4. Patient Content</h2>
            <p>In these Website Standard Terms and Conditions, "Patient Content" shall mean any medical history, audio, video text, images, or other material you choose to submit to this Website. By submitting Patient Content, you grant Healing Nest Care a non-exclusive, worldwide irrevocable, sub-licensable license to use it in order to provide you with medical care and services as governed by our Privacy Policy.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">5. No Warranties</h2>
            <p>This Website is provided "as is," with all faults, and Healing Nest Care express no representations or warranties, of any kind related to this Website or the materials contained on this Website. Also, nothing contained on this Website shall be interpreted as advising you over a certified medical practitioner's direct advice.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">6. Limitation of Liability</h2>
            <p>In no event shall Healing Nest Care, nor any of its officers, directors, and employees, be held liable for anything arising out of or in any way connected with your use of this Website whether such liability is under contract. Healing Nest Care, including its officers, directors, and employees shall not be held liable for any indirect, consequential, or special liability arising out of or in any way related to your use of this Website.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">7. Severability</h2>
            <p>If any provision of these Terms is found to be invalid under any applicable law, such provisions shall be deleted without affecting the remaining provisions herein.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#0a1e56] mb-3">8. Variation of Terms</h2>
            <p>Healing Nest Care is permitted to revise these Terms at any time as it sees fit, and by using this Website you are expected to review these Terms on a regular basis.</p>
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
