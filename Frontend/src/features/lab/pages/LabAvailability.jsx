import React, { useState, useEffect } from 'react';
import { Search, Loader2, Microscope, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import Swal from 'sweetalert2';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { getAvailability, toggleAvailability, getLabProfile } from '../services/labService';

function LabAvailability() {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [profile, setProfile] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [availabilityData, profileData] = await Promise.all([
        getAvailability(),
        getLabProfile()
      ]);
      setTests(availabilityData);
      setProfile(profileData);
    } catch (error) {
      console.error("Error fetching availability:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggle = async (id) => {
    setTogglingId(id);
    try {
      const updated = await toggleAvailability(id);
      setTests(prev => prev.map(t => t.id === id ? updated : t));
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to update status. Please try again.',
        confirmButtonColor: '#061E8A'
      });
    } finally {
      setTogglingId(null);
    }
  };

  const filteredTests = tests.filter(test => {
    const query = searchQuery.toLowerCase();
    return query === '' || 
      (test.testCode && test.testCode.toLowerCase().includes(query)) ||
      (test.testName && test.testName.toLowerCase().includes(query));
  });

  return (
    <div className="flex flex-col h-screen bg-[#F8F9FB] font-['Poppins',sans-serif]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-8 max-w-6xl mx-auto">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-3">
              <Link to="/lab/dashboard" className="hover:text-[#061E8A] transition-colors">Dashboard</Link>
              <span>›</span>
              <span className="text-gray-600 font-semibold">Lab Availability</span>
            </div>

            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
                  <Microscope className="text-[#061E8A]" size={26} />
                  Lab Availability
                </h1>
                <p className="text-sm text-gray-400 font-medium mt-0.5">
                  Configure which tests are currently available for ordering
                </p>
              </div>

              <div className="relative w-full md:w-80">
                <input
                  type="text"
                  placeholder="Search test name or code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-[#061E8A] focus:border-transparent outline-none transition-all text-sm"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-8 flex items-start gap-3">
              <AlertCircle className="text-[#061E8A] shrink-0 mt-0.5" size={20} />
              <div className="text-sm text-blue-800">
                <p className="font-bold mb-0.5">Important Note:</p>
                <p className="opacity-80">Marking a test as <span className="font-bold">Inactive</span> will immediately hide it from the Doctor's request list. Use this if reagents are out of stock or equipment is down.</p>
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-32 gap-4">
                <Loader2 className="animate-spin text-[#061E8A]" size={40} />
                <p className="text-gray-400 font-medium animate-pulse">Fetching service registry...</p>
              </div>
            ) : filteredTests.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTests.map((test) => (
                  <div 
                    key={test.id}
                    className={`bg-white rounded-[2rem] p-6 border-2 transition-all duration-300 shadow-sm
                      ${test.status === 'Active' ? 'border-gray-50' : 'border-red-50 bg-red-50/10'}`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="px-3 py-1 bg-gray-100 rounded-lg text-xs font-black text-gray-500 tracking-widest uppercase">
                        {test.testCode || 'NO-CODE'}
                      </div>
                      <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-tight
                        ${test.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {test.status === 'Active' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {test.status}
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-gray-900 mb-6 leading-tight min-h-[3.5rem]">
                      {test.testName}
                    </h3>

                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Availability</span>
                      
                      <button
                        onClick={() => handleToggle(test.id)}
                        disabled={togglingId === test.id}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none cursor-pointer
                          ${test.status === 'Active' ? 'bg-[#061E8A]' : 'bg-gray-300'}
                          ${togglingId === test.id ? 'opacity-50 cursor-wait' : ''}`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-200 shadow-sm
                            ${test.status === 'Active' ? 'translate-x-6' : 'translate-x-1'}`}
                        />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-20 text-center border-2 border-dashed border-gray-100">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search size={32} className="text-gray-300" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">No tests found</h3>
                <p className="text-gray-500 max-w-xs mx-auto">We couldn't find any tests matching your search in the {profile?.assignedLab}.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default LabAvailability;
