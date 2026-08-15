import sys

file_path = 'Frontend/src/features/nurse/pages/HeadNurseSchedule.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

live_clock_component = """const LiveClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm text-xs font-bold text-gray-600 flex items-center gap-2">
      <Clock size={14} className="text-[#061E8A]" />
      <span>{time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      <span className="text-gray-300">|</span>
      <span className="text-[#061E8A]">{time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
    </div>
  );
};

export default function HeadNurseSchedule() {"""

if "const LiveClock" not in content:
    content = content.replace("export default function HeadNurseSchedule() {", live_clock_component)
    
    # Now find where to insert it in the UI.
    header_block = """          <div>
            <h1 className="text-[28px] font-bold text-[#061E8A]">Nursing Administration Schedule</h1>
            <p className="text-sm text-gray-500 mt-1">Real-time overview of clinical area staffing and shift assignments.</p>
          </div>
          <div className="flex gap-3">"""
          
    new_header_block = """          <div>
            <h1 className="text-[28px] font-bold text-[#061E8A]">Nursing Administration Schedule</h1>
            <p className="text-sm text-gray-500 mt-1">Real-time overview of clinical area staffing and shift assignments.</p>
          </div>
          <div className="flex gap-3 items-center">
            <LiveClock />
            <button onClick={fetchData} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-lg transition-colors border border-gray-200">
              Refresh
            </button>"""
            
    # Remove the existing Refresh button from the block if present, so we replace correctly
    if "Refresh" in content:
        # Actually I will just replace the smaller target
        target = """          <div className="flex gap-3">
            <button onClick={fetchData} className="px-4 py-2 bg-gray-100"""
        replacement = """          <div className="flex gap-3 items-center">
            <LiveClock />
            <button onClick={fetchData} className="px-4 py-2 bg-gray-100"""
        content = content.replace(target, replacement)
        
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Added LiveClock to HeadNurseSchedule.jsx")

# For OTSchedule.jsx
file_path_ot = 'Frontend/src/features/nurse/pages/OTSchedule.jsx'
with open(file_path_ot, 'r', encoding='utf-8') as f:
    content_ot = f.read()

live_clock_component_ot = """import {
  Users, User, AlertTriangle, Bell, Wifi,
  CheckSquare, Square, Plus, ChevronRight, Clock
} from "lucide-react";

const LiveClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm text-xs font-bold text-gray-600 flex items-center gap-2">
      <Clock size={14} className="text-[#061E8A]" />
      <span>{time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      <span className="text-gray-300">|</span>
      <span className="text-[#061E8A]">{time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
    </div>
  );
};

export default function OTSchedule() {"""

if "const LiveClock" not in content_ot:
    # First, we replace the imports to add Clock
    imports_target = """import {
  Users, User, AlertTriangle, Bell, Wifi,
  CheckSquare, Square, Plus, ChevronRight
} from "lucide-react";"""
    if imports_target in content_ot:
        content_ot = content_ot.replace(imports_target, "")
        
    content_ot = content_ot.replace("export default function OTSchedule() {", live_clock_component_ot)
    
    # Insert in the UI header
    header_ot_target = """          <div>
            <h1 className="text-[28px] font-black text-[#061E8A]">Operation Theater Dashboard</h1>
            <p className="text-sm text-gray-500 font-medium mt-1">Real-time status and alerts for assigned OT rooms.</p>
          </div>
          <div className="flex gap-3">"""
          
    header_ot_replacement = """          <div>
            <h1 className="text-[28px] font-black text-[#061E8A]">Operation Theater Dashboard</h1>
            <p className="text-sm text-gray-500 font-medium mt-1">Real-time status and alerts for assigned OT rooms.</p>
          </div>
          <div className="flex gap-3 items-center">
            <LiveClock />"""
            
    content_ot = content_ot.replace(header_ot_target, header_ot_replacement)
    with open(file_path_ot, 'w', encoding='utf-8') as f:
        f.write(content_ot)
    print("Added LiveClock to OTSchedule.jsx")

