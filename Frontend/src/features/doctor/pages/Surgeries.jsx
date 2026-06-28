import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Play, Calendar as CalendarIcon, MoreVertical, XCircle, RotateCcw, Eye, ChevronLeft, ChevronRight } from 'lucide-react';

// Displays the doctor's schedule for upcoming surgical procedures.

const Surgeries = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const getInitialSelectedDate = () => {
    try {
      const params = new URLSearchParams(location.search);
      const dateParam = params.get('date');
      if (dateParam) {
        const parsed = new Date(`${dateParam}T00:00:00`);
        if (!Number.isNaN(parsed.getTime())) return parsed;
      }
    } catch (e) {
      // ignore and fallback to today
    }
    return new Date();
  };

  const [today, setToday] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(getInitialSelectedDate);

  // Mock states for surgeries until backend is wired
  const [surgeries, setSurgeries] = useState([]);
  const [loadingSurgeries, setLoadingSurgeries] = useState(false);
  const [surgeriesError, setSurgeriesError] = useState('');
  
  const dateInputRef = useRef(null);

  const [activeMenu, setActiveMenu] = useState(null);
  const [activeView, setActiveView] = useState('scheduled');

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      1
    );
    const timeoutMs = nextMidnight.getTime() - now.getTime();
    const timer = setTimeout(() => setToday(new Date()), timeoutMs);
    return () => clearTimeout(timer);
  }, [today]);

  const toDateInputValue = (value) => {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      const dateString = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
      if (params.get('date') !== dateString) {
        params.set('date', dateString);
        navigate(`${location.pathname}?${params.toString()}`, { replace: true });
      }
    } catch (e) {
      // ignore
    }
  }, [selectedDate, location.pathname, navigate]);

  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      const dateParam = params.get('date');
      if (dateParam) {
        const parsed = new Date(`${dateParam}T00:00:00`);
        if (!Number.isNaN(parsed.getTime()) && parsed.getTime() !== selectedDate.getTime()) {
          setSelectedDate(parsed);
        }
      }
    } catch (e) {
      // ignore
    }
  }, [location.search]);

  const selectedDateLabel = selectedDate.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  const selectedDatePickerValue = toDateInputValue(selectedDate);
  const isSelectedDateToday =
    selectedDate.getFullYear() === today.getFullYear() &&
    selectedDate.getMonth() === today.getMonth() &&
    selectedDate.getDate() === today.getDate();

  // Mock computations
  const selectedDateSurgeries = [];
  const completedSurgeries = [];
  const scheduledSurgeries = [];

  const counts = {
    total: selectedDateSurgeries.length,
    completed: completedSurgeries.length,
    scheduled: scheduledSurgeries.length
  };

  const changeSelectedDateBy = (days) => {
    try {
      const next = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + days);
      setSelectedDate(next);
      setActiveMenu(null);
      setActiveView('scheduled');
    } catch (e) {
      // ignore invalid date changes
    }
  };

  const handlePrevDate = () => changeSelectedDateBy(-1);
  const handleNextDate = () => changeSelectedDateBy(1);

  const renderScheduledTable = () => (
    <table className="w-full text-left border-collapse">
      <thead className="sticky top-0 bg-white z-10">
        <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
          <th className="py-4 px-6 rounded-l-xl">Time</th>
          <th className="py-4 px-6">Patient Name</th>
          <th className="py-4 px-6">Surgery Type</th>
          <th className="py-4 px-6 text-center rounded-r-xl">Action</th>
        </tr>
      </thead>
      <tbody>
        {loadingSurgeries ? (
          <tr>
            <td colSpan="4" className="text-center py-12 text-gray-400 italic">Loading surgeries...</td>
          </tr>
        ) : surgeriesError ? (
          <tr>
            <td colSpan="4" className="text-center py-12 text-[#D84B4B] italic">{surgeriesError}</td>
          </tr>
        ) : scheduledSurgeries.length === 0 ? (
          <tr>
            <td colSpan="4" className="text-center py-12 text-gray-400 italic">No scheduled surgeries yet.</td>
          </tr>
        ) : null}
      </tbody>
    </table>
  );

  const renderCompletedTable = () => (
    <table className="w-full text-left border-collapse">
      <thead className="sticky top-0 bg-white z-10">
        <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
          <th className="py-4 px-6 rounded-l-xl whitespace-nowrap">Patient ID</th>
          <th className="py-4 px-6 whitespace-nowrap">Patient Name</th>
          <th className="py-4 px-6 whitespace-nowrap">Surgery Type</th>
          <th className="py-4 px-6 whitespace-nowrap">Time</th>
          <th className="py-4 px-6 whitespace-nowrap">Status</th>
          <th className="py-4 px-6 text-center rounded-r-xl whitespace-nowrap">Activity</th>
        </tr>
      </thead>
      <tbody>
        {loadingSurgeries ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-gray-400 italic">Loading completed surgeries...</td>
          </tr>
        ) : surgeriesError ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-[#D84B4B] italic">{surgeriesError}</td>
          </tr>
        ) : completedSurgeries.length === 0 ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-gray-400 italic">No completed surgeries yet.</td>
          </tr>
        ) : null}
      </tbody>
    </table>
  );

  const renderSelectedDateTable = () => (
    <table className="w-full text-left border-collapse">
      <thead className="sticky top-0 bg-white z-10">
        <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
          <th className="py-4 px-6 rounded-l-xl whitespace-nowrap">Patient ID</th>
          <th className="py-4 px-6 whitespace-nowrap">Patient Name</th>
          <th className="py-4 px-6 whitespace-nowrap">Surgery Type</th>
          <th className="py-4 px-6 whitespace-nowrap">Time</th>
          <th className="py-4 px-6 whitespace-nowrap">Status</th>
          <th className="py-4 px-6 text-center rounded-r-xl whitespace-nowrap">Activity</th>
        </tr>
      </thead>
      <tbody>
        {loadingSurgeries ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-gray-400 italic">Loading surgeries...</td>
          </tr>
        ) : surgeriesError ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-[#D84B4B] italic">{surgeriesError}</td>
          </tr>
        ) : selectedDateSurgeries.length === 0 ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-gray-400 italic">No surgeries for this date.</td>
          </tr>
        ) : null}
      </tbody>
    </table>
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-8 overflow-hidden">
      
      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center shrink-0">
        <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
          Surgery Schedule
        </h1>
        <div className="flex items-center gap-4">

          <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl shadow-sm border border-gray-100">
            <button
              type="button"
              onClick={handlePrevDate}
              aria-label="Previous day"
              className="text-gray-500 hover:text-gray-700 p-2 rounded-md"
            >
              <ChevronLeft size={18} />
            </button>

            <CalendarIcon size={18} className="text-[#4DA3D4]" />

            <button
              type="button"
              onClick={() => {
                if (dateInputRef.current?.showPicker) {
                  dateInputRef.current.showPicker();
                  return;
                }

                dateInputRef.current?.click();
              }}
              className="text-[13px] font-bold text-gray-700 outline-none bg-transparent whitespace-nowrap"
            >
              {selectedDateLabel}
            </button>

            <button
              type="button"
              onClick={handleNextDate}
              aria-label="Next day"
              className="text-gray-500 hover:text-gray-700 p-2 rounded-md"
            >
              <ChevronRight size={18} />
            </button>

            <input
              ref={dateInputRef}
              type="date"
              value={selectedDatePickerValue}
              onChange={(event) => {
                const nextDate = new Date(`${event.target.value}T00:00:00`);
                if (!Number.isNaN(nextDate.getTime())) {
                  setSelectedDate(nextDate);
                  setActiveMenu(null);
                  setActiveView('scheduled');
                }
              }}
              aria-label="Select surgery date"
              className="sr-only"
            />
          </div>
        </div>
      </div>

      {isSelectedDateToday ? (
        <>
          {/* ================= SUMMARY CARDS ================= */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('scheduled')}
              className={`text-left bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#4DA3D4] transition-all ${activeView === 'scheduled' ? 'ring-2 ring-[#4DA3D4]/20' : ''}`}
            >
              <p className="text-gray-500 text-[13px] font-medium">Total Surgeries</p>
              <p className="text-[28px] font-extrabold text-gray-900">{counts.total}</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('completed')}
              className={`text-left bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#3BB54A] transition-all ${activeView === 'completed' ? 'ring-2 ring-[#3BB54A]/20' : ''}`}
            >
              <p className="text-gray-500 text-[13px] font-medium">Completed</p>
              <p className="text-[28px] font-extrabold text-gray-900">{counts.completed}</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('scheduled')}
              className={`text-left bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#DF8686] transition-all ${activeView === 'scheduled' ? 'ring-2 ring-[#DF8686]/20' : ''}`}
            >
              <p className="text-gray-500 text-[13px] font-medium">Scheduled</p>
              <p className="text-[28px] font-extrabold text-gray-900">{counts.scheduled}</p>
            </button>
          </div>

          {/* ================= TABLE ================= */}
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
            <h2 className="text-[18px] font-semibold text-gray-900 tracking-tight">
              {activeView === 'completed' ? 'Completed Surgeries' : "Today's Schedule"}
            </h2>
            <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex h-full min-h-0 flex-col">
              <div className="flex-1 overflow-y-auto pr-2">
                {activeView === 'completed' ? renderCompletedTable() : renderScheduledTable()}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
          <h2 className="text-[18px] font-semibold text-gray-900 tracking-tight">
            Surgeries for {selectedDateLabel}
          </h2>
          <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex h-full min-h-0 flex-col">
            <div className="flex-1 overflow-y-auto pr-2">
              {renderSelectedDateTable()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Surgeries;
