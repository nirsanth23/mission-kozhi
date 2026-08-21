import React, { useState, useEffect, useCallback } from "react";
import {
  Search,
  Plus,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Download,
  Eye,
  Edit,
  History,
  SlidersHorizontal,
  FileText,
  UserCog
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getAllUsers } from "../../../services/adminService";
import { getCleanImageUrl } from "../../../utils/imageUtils";
import Breadcrumbs from "../components/Breadcrumbs";

const ITEMS_PER_PAGE = 11;

const AvatarInitials = ({ name }) => {
  const initials = name
    ? name
      .split(" ")
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
    : "?";
  return (
    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs border border-slate-200 flex-shrink-0 font-sans">
      {initials}
    </div>
  );
};

export default function UserRoleManagement() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const roleParam = searchParams.get("role");

  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);

  // Tab definitions matching the screenshot + Pharmacist selection
  const tabs = [
    { id: "all", label: "All Roles" },
    { id: "Doctor", label: "Doctor" },
    { id: "Nurse", label: "Nurse" },
    { id: "Receptionist", label: "Receptionist" },
    { id: "Lab Technician", label: "Lab Tech" },
    { id: "Pharmacist", label: "Pharmacist" },
    { id: "Deactivated", label: "Inactive" }
  ];

  // Fetch all staff users
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllUsers();
      setUsers(data);
      setFilteredUsers(data);
      setPage(1);
    } catch (err) {
      console.error(err);
      setError("Could not load users. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Sync active tab with search parameter from URL (sidebar or page click)
  useEffect(() => {
    if (roleParam) {
      if (roleParam === "Lab Admin" || roleParam === "LabAdmin" || roleParam === "Lab Technician" || roleParam === "Lab Tech") {
        setActiveTab("Lab Technician");
      } else {
        setActiveTab(roleParam);
      }
    } else {
      setActiveTab("all");
    }
  }, [roleParam]);

  // Handle Tab Click and update search parameters
  const handleTabChange = (tabId) => {
    if (tabId === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ role: tabId });
    }
  };

  // Filter & Search Logic
  useEffect(() => {
    let result = users;

    // Filter by tab
    if (activeTab === "Deactivated") {
      result = result.filter((u) => u.status === "Deactivated" || u.status === "Inactive");
    } else if (activeTab !== "all") {
      result = result.filter((u) => u.role === activeTab);
    }

    // Filter by search query
    if (search.trim() !== "") {
      const q = search.toLowerCase();
      result = result.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q) ||
          u.nic.toLowerCase().includes(q) ||
          (u.email && u.email.toLowerCase().includes(q))
      );
    }

    setFilteredUsers(result);
    setPage(1);
  }, [search, activeTab, users]);

  // Pagination Math
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
  const paginated = filteredUsers.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // Date Formatting Helper (YYYY-MM-DD HH:mm format matching screenshot)
  const formatDateTime = (str) => {
    if (!str) return "—";
    try {
      const d = new Date(str);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const hh = String(d.getHours()).padStart(2, "0");
      const min = String(d.getMinutes()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
    } catch {
      return str;
    }
  };

  // Mapped display role for standard pills
  const getDisplayRole = (role) => {
    if (role === "Lab Technician") return "Lab Tech";
    return role;
  };

  // CSV Export Utility
  const handleExportCSV = () => {
    const headers = ["HMS ID", "Name", "Role", "Department / Assignment", "NIC", "Phone", "Last Login", "Status"];
    const rows = filteredUsers.map((u) => [
      u.id,
      u.name,
      u.role === "Nurse" ? (u.nurseType || "Nurse") : getDisplayRole(u.role),
      u.department || "—",
      u.nic,
      u.phone || "—",
      u.lastLogin ? new Date(u.lastLogin).toLocaleString() : "—",
      u.status
    ]);

    const csvContent = [headers, ...rows]
      .map((e) => e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `staff_directory_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setExportOpen(false);
  };

  // Print PDF Utility
  const handlePrintPDF = () => {
    const printWindow = window.open("", "_blank", "width=1000,height=800");
    const htmlContent = `
      <html>
        <head>
          <title>Staff Directory Report</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #333; margin: 40px; }
            h1 { margin-bottom: 5px; font-size: 24px; color: #061E8A; }
            p { margin-top: 0; font-size: 14px; color: #666; margin-bottom: 30px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { border-bottom: 2px solid #E2E8F0; text-align: left; padding: 12px; font-size: 13px; font-weight: 600; color: #4A5568; background-color: #F8FAFC; }
            td { border-bottom: 1px solid #EDF2F7; padding: 12px; font-size: 13px; color: #2D3748; }
            .badge { display: inline-block; padding: 4px 8px; border-radius: 9999px; font-size: 11px; font-weight: 500; text-align: center; }
            .badge-active { background-color: #DEF7EC; color: #03543F; }
            .badge-inactive { background-color: #F8D7DA; color: #721C24; }
          </style>
        </head>
        <body>
          <h1>HMS - Staff Directory Report</h1>
          <p>Generated on ${new Date().toLocaleString()} | Filtered by role: <strong>${activeTab === "all" ? "All Roles" : activeTab}</strong></p>
          <table>
            <thead>
              <tr>
                <th>HMS ID</th>
                <th>Name</th>
                <th>Role</th>
                <th>Department / Assignment</th>
                <th>NIC</th>
                <th>Phone</th>
                <th>Last Login</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${filteredUsers
        .map(
          (u) => `
                <tr>
                  <td style="font-family: monospace; font-weight: bold;">${u.id}</td>
                  <td>${u.name}</td>
                  <td>${u.role === "Nurse" ? (u.nurseType || "Nurse") : getDisplayRole(u.role)}</td>
                  <td>${u.department || "—"}</td>
                  <td>${u.nic}</td>
                  <td>${u.phone || "—"}</td>
                  <td>${u.lastLogin ? new Date(u.lastLogin).toLocaleString("en-GB") : "—"}</td>
                  <td>
                    <span class="badge ${u.status === "Active" ? "badge-active" : "badge-inactive"}">
                      ${u.status}
                    </span>
                  </td>
                </tr>
              `
        )
        .join("")}
            </tbody>
          </table>
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `;
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setExportOpen(false);
  };

  return (
    <div className="flex flex-col h-full p-6">
      {/* Header section */}
      <Breadcrumbs
        items={[
          { label: "User & Role Management" }
        ]}
      />
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-[25px] font-bold text-[#061E8A]">User management</h1>
        </div>
        <button
          onClick={() => navigate(activeTab !== "all" && activeTab !== "Deactivated" ? `/admin/add-user?role=${encodeURIComponent(activeTab)}` : "/admin/add-user")}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <Plus size={14} />
          <span>Add New User</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col flex-1 overflow-hidden">
        {/* Card Toolbar - matching screenshot style */}
        <div className="p-3.5 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white select-none">
          {/* Left Side: Staff Directory and Tabs */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <span className="text-sm font-bold text-gray-800">Staff Directory</span>
            <div className="h-4 w-[1px] bg-gray-200"></div>
            <div
              className="flex items-center gap-1 scrollbar-none"
              style={{ msOverflowStyle: "none", scrollbarWidth: "none" }}
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all border ${activeTab === tab.id
                      ? "bg-blue-50 text-[#061E8A] border-transparent"
                      : "text-gray-500 hover:text-gray-800 hover:bg-gray-50 border-transparent"
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Right Side: Search, Audit details, Filter, Export */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search name or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-7 pr-2.5 py-1 w-36 bg-gray-50 border border-gray-200 rounded-lg text-[11px] focus:outline-none focus:ring-1 focus:ring-[#061E8A] transition-all"
              />
              <Search size={10} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>

            {/* View System Audit Link */}
            <button
              onClick={() => navigate("/admin/audit-logs")}
              className="flex items-center gap-0.5 text-[11px] font-bold text-[#061E8A] hover:text-blue-700 transition-colors mr-1"
            >
              <History size={12} />
              <span>View System Audit Details</span>
            </button>


            {/* Download Icon / Dropdown */}
            <div className="relative">
              <button
                onClick={() => setExportOpen(!exportOpen)}
                className="p-1 text-gray-455 hover:text-gray-800 hover:bg-gray-50 rounded-lg transition-all"
              >
                <Download size={13} />
              </button>

              {exportOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)}></div>
                  <div className="absolute right-0 mt-1.5 w-44 bg-white border border-gray-100 rounded-lg shadow-lg py-1 z-20 text-xs text-gray-700">
                    <button
                      onClick={handleExportCSV}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-gray-50 transition-all font-medium"
                    >
                      <FileText size={14} className="text-gray-400" />
                      <span>Download CSV (Excel)</span>
                    </button>
                    <button
                      onClick={handlePrintPDF}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-gray-50 transition-all font-medium"
                    >
                      <UserCog size={14} className="text-gray-400" />
                      <span>Print PDF Report</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Unified Directory Table - with min-w-800 to fit screen and prevent horizontal scrolls */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse min-w-[850px] table-auto">
            <thead>
              <tr className="bg-[#061E8A] text-white">
                <th className="py-2 px-3.5 font-bold text-xs uppercase tracking-wider w-[20%] whitespace-nowrap text-left">
                  Name
                </th>
                <th className="py-2 px-3.5 font-bold text-xs uppercase tracking-wider w-[12%] whitespace-nowrap text-left">
                  Dept
                </th>
                <th className="py-2 px-3.5 font-bold text-xs uppercase tracking-wider w-[11%] whitespace-nowrap text-left">
                  Role
                </th>
                <th className="py-2 px-3.5 font-bold text-xs uppercase tracking-wider w-[11%] whitespace-nowrap text-left">
                  NIC
                </th>
                <th className="py-2 px-3.5 font-bold text-xs uppercase tracking-wider w-[12%] whitespace-nowrap text-left">
                  Phone Number
                </th>
                <th className="py-2 px-3.5 font-bold text-xs uppercase tracking-wider w-[13%] whitespace-nowrap text-left">
                  Last Login
                </th>
                <th className="py-2 px-3.5 font-bold text-xs uppercase tracking-wider w-[11%] whitespace-nowrap text-left">
                  Status
                </th>
                <th className="py-2 px-3.5 font-bold text-xs uppercase tracking-wider text-center w-[10%] whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((user) => (
                <tr key={user.id} className="border-b border-gray-100 hover:bg-slate-50/60 transition-colors">
                  {/* Name Column */}
                  <td className="py-1 px-3.5 text-xs font-medium whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {user.profilePic ? (
                        <img
                          src={getCleanImageUrl(user.profilePic)}
                          alt={user.name}
                          className="w-8 h-8 rounded-full object-cover border border-gray-100 shadow-sm flex-shrink-0"
                        />
                      ) : (
                        <AvatarInitials name={user.name} />
                      )}
                      <div>
                        <Link
                          to={`/admin/management/user/${user.dbId}?role=${encodeURIComponent(
                            user.role
                          )}&name=${encodeURIComponent(user.name)}`}
                          className="text-gray-800 font-bold hover:text-blue-600 transition-colors leading-tight text-[12px]"
                        >
                          {user.name}
                        </Link>
                        <div className="text-[9.5px] text-gray-400 font-mono mt-0.5">UID: {user.id}</div>
                      </div>
                    </div>
                  </td>

                  {/* Department Column */}
                  <td className="py-1 px-3.5 text-[11.5px] text-gray-700 whitespace-nowrap font-bold">
                    {user.department || "—"}
                  </td>

                  {/* Role Column */}
                  <td className="py-1 px-3.5 text-xs whitespace-nowrap">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-650 rounded text-[10.5px] font-semibold border border-slate-200/60">
                      {user.role === "Nurse" ? (user.nurseType || "Nurse") : getDisplayRole(user.role)}
                    </span>
                  </td>

                  {/* NIC Column */}
                  <td className="py-1 px-3.5 text-[11.5px] text-gray-600 whitespace-nowrap font-medium">
                    {user.nic || "—"}
                  </td>

                  {/* Phone Number Column */}
                  <td className="py-1 px-3.5 text-[11.5px] text-gray-600 whitespace-nowrap font-medium">
                    {user.phone || "—"}
                  </td>

                  {/* Last Login Column */}
                  <td className="py-1 px-3.5 text-[11px] text-gray-500 whitespace-nowrap font-mono">
                    {formatDateTime(user.lastLogin)}
                  </td>

                  {/* Status Column */}
                  <td className="py-1 px-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${user.status === "Active"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                          : "bg-[#FDF3F3] text-rose-700 border-[#FDE3E3]"
                        }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${user.status === "Active" ? "bg-emerald-500" : "bg-rose-500"
                          }`}
                      ></span>
                      {user.status}
                    </span>
                  </td>

                  {/* Actions Column */}
                  <td className="py-1 px-3.5 text-center whitespace-nowrap">
                    <div className="flex items-center gap-2 justify-center">
                      <button
                        onClick={() =>
                          navigate(
                            `/admin/management/user/${user.dbId}?role=${encodeURIComponent(
                              user.role
                            )}&name=${encodeURIComponent(user.name)}`
                          )
                        }
                        className="text-[#061E8A] hover:text-blue-600 transition-colors p-1 hover:bg-gray-100 rounded"
                        title="View Profile"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        onClick={() =>
                          navigate(
                            `/admin/management/user/${user.dbId}?role=${encodeURIComponent(
                              user.role
                            )}&name=${encodeURIComponent(user.name)}`
                          )
                        }
                        className="text-gray-500 hover:text-gray-800 transition-colors p-1 hover:bg-gray-100 rounded"
                        title="Edit Profile"
                      >
                        <Edit size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Toolbar */}
        <div className="p-2.5 border-t border-gray-100 flex justify-between items-center bg-gray-50/50 select-none">
          <span className="text-[11.5px] text-gray-500 font-medium">
            Showing {filteredUsers.length === 0 ? 0 : (page - 1) * ITEMS_PER_PAGE + 1}-
            {Math.min(page * ITEMS_PER_PAGE, filteredUsers.length)} of {filteredUsers.length} staff members
          </span>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1 border border-gray-200 rounded-lg text-gray-500 bg-white hover:shadow-sm disabled:opacity-40 disabled:hover:shadow-none disabled:hover:bg-transparent transition-all cursor-pointer"
            >
              <ChevronLeft size={13} />
            </button>

            <div className="flex gap-1">
              {Array.from({ length: totalPages }).map((_, index) => {
                const pageNum = index + 1;
                if (
                  pageNum === 1 ||
                  pageNum === totalPages ||
                  Math.abs(pageNum - page) <= 1
                ) {
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${page === pageNum
                          ? "bg-[#061E8A] text-white border-[#061E8A]"
                          : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                        }`}
                    >
                      {pageNum}
                    </button>
                  );
                } else if (
                  (pageNum === 2 && page > 3) ||
                  (pageNum === totalPages - 1 && page < totalPages - 2)
                ) {
                  return (
                    <span key={pageNum} className="px-1.5 py-1 text-[11px] text-gray-400 font-bold select-none">
                      ...
                    </span>
                  );
                }
                return null;
              })}
            </div>

            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1 border border-gray-200 rounded-lg text-gray-500 bg-white hover:shadow-sm disabled:opacity-40 disabled:hover:shadow-none disabled:hover:bg-transparent transition-all cursor-pointer"
            >
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
