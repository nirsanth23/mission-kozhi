import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

function UploadReport() {
  const [result, setResult] = useState('107');
  const [remarks, setRemarks] = useState('');

  const handleSubmit = () => {
    console.log({ result, remarks });
  };

  return (
    <div className="flex flex-col h-screen bg-[#F9F9F9]">
      {/* Top Navbar */}
      <Navbar />

      {/* Main Layout: Sidebar + Content */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          {/* Content */}
          <div className="px-8 py-6 space-y-6">
            <h1 className="text-[22px] font-bold text-black">Report Entry</h1>
          {/* Patient Info */}
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] p-6 flex gap-6">
            <div className="flex items-center gap-4 w-1/3 border-r">
              <img
                src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200"
                alt="Patient"
                className="w-24 h-24 rounded-full object-cover"
              />
              <div>
                <h3 className="font-bold text-lg">Mr. Harikeshan</h3>
                <p className="text-sm text-gray-500">HMS01</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-sm text-gray-700 w-2/3">
              <p><strong>Sex:</strong> Female</p>
              <p><strong>Test:</strong> Blood Sugar</p>
              <p><strong>Collected:</strong> 10:25 am</p>

              <p><strong>Age:</strong> 27</p>
              <p><strong>Sample:</strong> Blood</p>
              <p><strong>Processed:</strong> 10:45 am</p>

              <p><strong>Doctor:</strong> Dr. Perera</p>
            </div>
          </div>

          {/* Result Entry */}
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] p-6">
            <h2 className="text-lg font-bold mb-4">Result Entry</h2>

            <div className="bg-[#F1F1F1] px-6 py-4 rounded-2xl mb-2">
              <div className="grid grid-cols-[1fr_140px_100px_1fr] text-sm font-semibold text-gray-800">
                <div>Parameter</div>
                <div>Result</div>
                <div>Unit</div>
                <div>Reference Range</div>
              </div>
            </div>

            <div className="px-6 py-4">
              <div className="grid grid-cols-[1fr_140px_100px_1fr] items-center text-sm text-gray-700">
                <div>Fasting Blood Sugar</div>
                <div>
                  <input
                    type="number"
                    value={result}
                    onChange={(e) => setResult(e.target.value)}
                    className="w-full px-3 py-1 border rounded-lg focus:ring-2 focus:ring-[#2aa7ff]"
                  />
                </div>
                <div>mg/dL</div>
                <div>70 – 110</div>
              </div>
            </div>
          </div>

          {/* Remarks */}
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] p-6">
            <h2 className="text-lg font-bold mb-3">Technician Remarks</h2>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows="4"
              className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-[#2aa7ff]"
              placeholder="Enter remarks here..."
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-4">
            <button className="px-6 py-2 bg-gray-300 rounded-lg text-gray-700 hover:bg-gray-400">
              Save Draft
            </button>
            <button
              onClick={handleSubmit}
              className="px-6 py-2 bg-[#2aa7ff] text-white rounded-lg hover:bg-[#0a84ff]"
            >
              Submit Report
            </button>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UploadReport;
