import React, { useEffect, useMemo, useState } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  Filter,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  DollarSign,
  X,
  Calendar,
} from "lucide-react";
import Swal from "sweetalert2";

function getRowKey(row) {
  return row?.uid ?? `${row?.id}|${row?.admissionDate}|${row?.dischargeDate}|${row?.ward}|${row?.room}`;
}

function splitCsvItemsWithFee(csvText, totalFee) {
  const items = String(csvText || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

  if (!items.length) return [];

  const safeTotal = Math.max(0, Number(totalFee) || 0);
  const base = Math.floor(safeTotal / items.length);
  let remainder = safeTotal - base * items.length;

  return items.map((name) => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    return { name, fee: base + extra };
  });
}

function splitLabAndServiceFees(labCsv, serviceCsv, totalFee) {
  const labNames = String(labCsv || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  const serviceNames = String(serviceCsv || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

  const tagged = [
    ...labNames.map((name) => ({ type: "lab", name })),
    ...serviceNames.map((name) => ({ type: "service", name })),
  ];

  if (!tagged.length) return { labItems: [], serviceItems: [] };

  const safeTotal = Math.max(0, Number(totalFee) || 0);
  const base = Math.floor(safeTotal / tagged.length);
  let remainder = safeTotal - base * tagged.length;

  const withFee = tagged.map((entry) => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    return { ...entry, fee: base + extra };
  });

  return {
    labItems: withFee.filter((x) => x.type === "lab"),
    serviceItems: withFee.filter((x) => x.type === "service"),
  };
}

export default function Inpatient() {
  // This page manages the list of admitted patients and their billing details.
  const location = useLocation();
  const navigate = useNavigate();

  const [rows, setRows] = useState([]);

  const [query, setQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("");
  const [page, setPage] = useState(1);

  const [wardFilter, setWardFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);

  const [selectedFeePatient, setSelectedFeePatient] = useState(null);
  const [paymentStatusByPatient, setPaymentStatusByPatient] = useState({});
  const [editingRow, setEditingRow] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [wards, setWards] = useState([]);
  const [beds, setBeds] = useState([]);
  const [loadingWards, setLoadingWards] = useState(false);
  const [nursingVisits, setNursingVisits] = useState([]);
  const [extraServices, setExtraServices] = useState([]);
  const [loadingNursingData, setLoadingNursingData] = useState(false);
  const [otherPricing, setOtherPricing] = useState([]);
  const [showPageDropdown, setShowPageDropdown] = useState(false);
  
  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showDocs, setShowDocs] = useState(false);

  // Fetch nursing and extra service charges when viewing a patient's fee details.
  useEffect(() => {
    const fetchNursingData = async () => {
      if (!selectedFeePatient) {
        setNursingVisits([]);
        setExtraServices([]);
        return;
      }
      
      setLoadingNursingData(true);
      try {
        const patientId = selectedFeePatient.id;
        
        const [visitsRes, servicesRes] = await Promise.all([
          fetch(`/api/nurse/inpatient/visits/patient/${patientId}`, { headers: getAuthHeaders() }),
          fetch(`/api/nurse/inpatient/services/patient/${patientId}`, { headers: getAuthHeaders() })
        ]);
        
        if (visitsRes.ok) {
          const visitsData = await visitsRes.json();
          setNursingVisits(visitsData);
        }
        
        if (servicesRes.ok) {
          const servicesData = await servicesRes.json();
          setExtraServices(servicesData);
        }
      } catch (err) {
        console.error("Error fetching nursing data:", err);
      } finally {
        setLoadingNursingData(false);
      }
    };
    
    fetchNursingData();
  }, [selectedFeePatient]);

  const groupedVisits = useMemo(() => {
    const groups = {};
    nursingVisits.forEach((v) => {
      const key = `${v.visitType}-${v.nurseName}`;
      if (!groups[key]) {
        groups[key] = { ...v, count: 0, totalFee: 0 };
      }
      groups[key].count += 1;
      groups[key].totalFee += (v.fee || 0);
    });
    return Object.values(groups);
  }, [nursingVisits]);

  const groupedServices = useMemo(() => {
    const groups = {};
    extraServices.forEach((s) => {
      const key = `${s.serviceType}-${s.nurseName}`;
      if (!groups[key]) {
        groups[key] = { ...s, count: 0, totalGroupPrice: 0 };
      }
      groups[key].count += 1;
      groups[key].totalGroupPrice += (s.totalPrice || 0);
    });
    return Object.values(groups);
  }, [extraServices]);

  const doctorFeeItems = useMemo(
    () =>
      splitCsvItemsWithFee(
        selectedFeePatient?.doctorDetails?.names,
        selectedFeePatient?.doctorDetails?.fee
      ),
    [selectedFeePatient]
  );

  const nursingFeeItems = useMemo(
    () =>
      splitCsvItemsWithFee(
        selectedFeePatient?.nursingDetails?.names,
        selectedFeePatient?.nursingDetails?.fee
      ),
    [selectedFeePatient]
  );

  const { labItems, serviceItems } = useMemo(
    () =>
      splitLabAndServiceFees(
        selectedFeePatient?.labServices?.tests,
        selectedFeePatient?.labServices?.services,
        selectedFeePatient?.labServices?.fee
      ),
    [selectedFeePatient]
  );

  const roomChargeDetails = useMemo(() => {
    if (!selectedFeePatient) return { days: 0, daily: 0, total: 0 };
    
    const admission = new Date(selectedFeePatient.admissionDate);
    const discharge = selectedFeePatient.dischargeDate ? new Date(selectedFeePatient.dischargeDate) : new Date();
    const days = Math.ceil(Math.abs(discharge - admission) / (1000 * 60 * 60 * 24)) || 1;
    
    const wardPricingSection = otherPricing.find(s => s.title === "Ward Room Charges");
    const wardName = selectedFeePatient.ward?.toLowerCase() || "";
    const pricingItem = wardPricingSection?.items?.find(item => 
      wardName.includes(item.name.toLowerCase().replace(" room", "").replace(" ward", "")) ||
      item.name.toLowerCase().includes(wardName.replace(" ward", "").replace(" unit", ""))
    );
    
    const dailyCharge = pricingItem ? pricingItem.charge : 5000;
    return { 
      days, 
      daily: dailyCharge, 
      total: days * dailyCharge 
    };
  }, [selectedFeePatient, otherPricing]);

  const pageSize = 10;

  // Reload when coming back from NewInpatient or mount
  useEffect(() => {
    fetchInpatients();
  }, [location.state?.refresh]);

  useEffect(() => {
    const fetchWards = async () => {
      setLoadingWards(true);
      try {
        const response = await fetch("/api/admin/wards", {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          setWards(data);
        }
      } catch (err) {
        console.error("Failed to fetch wards:", err);
      } finally {
        setLoadingWards(false);
      }
    };
    fetchWards();
  }, []);

  useEffect(() => {
    const fetchOtherPricing = async () => {
      try {
        const response = await fetch("/api/admin/service-other-pricing", {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          setOtherPricing(data || []);
        }
      } catch (err) {
        console.error("Failed to fetch other pricing:", err);
      }
    };
    fetchOtherPricing();
  }, []);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const response = await fetch("/api/doctors", {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          setDoctors(data);
        }
      } catch (err) {
        console.error("Failed to fetch doctors:", err);
      }
    };
    fetchDoctors();
  }, []);

  const filteredDoctors = doctors.filter((d) =>
    d.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectDoctor = (doc) => {
    handleEditChange("doctorName", doc.name);
    setSearchTerm("");
    setShowDocs(false);
  };

  useEffect(() => {
    const fetchBeds = async () => {
      if (!editForm.ward) {
        setBeds([]);
        return;
      }
      try {
        const response = await fetch("/api/admin/beds", {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          // Filter beds by ward unit. 
          // Show Available ones OR the one the patient is currently in (so they don't HAVE to change)
          const filteredBeds = data.filter(bed => 
            bed.wardUnit === editForm.ward && 
            (bed.status === "Available" || String(bed.bedNumber) === String(editingRow?.room))
          );
          setBeds(filteredBeds);
        }
      } catch (err) {
        console.error("Failed to fetch beds:", err);
      }
    };
    if (editingRow) {
      fetchBeds();
    }
  }, [editForm.ward, editingRow]);

  // Fetch the list of all inpatients from the database.
  const fetchInpatients = async () => {
    try {
      const response = await fetch("/api/inpatient", {
        headers: getAuthHeaders()
      });
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      
      const mappedDBRows = data.map(dbRow => ({
        ...dbRow,
        uid: dbRow.id,
        id: dbRow.patientId,
        name: dbRow.patientName,
      }));
      
      setRows(mappedDBRows);
    } catch (err) {
      console.error("Error fetching inpatients:", err);
      setRows([]);
    }
  };

  // Wards list
  const WARDS = useMemo(() => {
    const wards = Array.from(new Set(rows.map((r) => r.ward).filter(Boolean)));
    return ["All", ...wards];
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return rows.filter((r) => {
      const matchesSearch =
        !q ||
        [
          r.id,
          r.name,
          r.diagnosis,
          r.ward,
          r.room,
          r.admissionDate,
          r.dischargeDate,
        ].some((v) => String(v ?? "").toLowerCase().includes(q));

      const matchesWard = wardFilter === "All" || r.ward === wardFilter;
      const matchesRoom = !roomFilter || String(r.room).includes(roomFilter);
      const matchesDate = !dateFilter || r.admissionDate === dateFilter;

      return matchesSearch && matchesWard && matchesRoom && matchesDate;
    });
  }, [rows, query, wardFilter, roomFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedRows = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const onAdd = () => navigate("/receptionist/inpatient/new");
  
  const onEdit = (row) => {
    setEditingRow(row);
    setEditForm({
      diagnosis: row.diagnosis,
      ward: row.ward,
      room: row.room,
      doctorName: row.doctorName || "",
      admissionDate: row.admissionDate,
      dischargeDate: row.dischargeDate || "",
    });
  };

  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const saveEdit = async () => {
    if (!editForm.diagnosis || !editForm.ward || !editForm.room || !editForm.admissionDate) {
      alert("Please fill all required fields.");
      return;
    }

    if (editingRow.uid && typeof editingRow.uid === 'number') {
      try {
        const payload = {
          patientId: editingRow.id,
          patientName: editingRow.name,
          diagnosis: editForm.diagnosis,
          ward: editForm.ward,
          room: editForm.room,
          doctorName: editForm.doctorName,
          admissionDate: editForm.admissionDate,
          dischargeDate: editForm.dischargeDate || null,
        };
        const response = await fetch(`/api/inpatient/${editingRow.uid}`, {
          method: "PUT",
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error("Failed to update");
      } catch (err) {
        console.error(err);
        Swal.fire("Error", "Failed to update record in DB.", "error");
        return;
      }
    }

    const updatedRow = {
      ...editingRow,
      diagnosis: editForm.diagnosis,
      ward: editForm.ward,
      room: editForm.room,
      doctorName: editForm.doctorName,
      admissionDate: editForm.admissionDate,
      dischargeDate: editForm.dischargeDate,
    };

    setRows((prev) =>
      prev.map((r) =>
        (r.uid && r.uid === editingRow.uid) ||
        (!r.uid &&
          r.id === editingRow.id &&
          r.admissionDate === editingRow.admissionDate &&
          r.ward === editingRow.ward &&
          r.room === editingRow.room)
          ? updatedRow
          : r
      )
    );

    setEditingRow(null);
    Swal.fire({
      title: "Updated!",
      text: "Inpatient details updated successfully.",
      icon: "success",
      timer: 1500,
      showConfirmButton: false,
    });
  };

  // Delete from UI + backend 
  // Remove an inpatient record and free up their assigned bed.
  const onDelete = async (row) => {
    const result = await Swal.fire({
      title: "Delete Inpatient?",
      html: `
        <div style="text-align: left; font-size: 14px; line-height: 1.6;">
          <p><strong>Patient:</strong> ${row.name}</p>
          <p><strong>ID:</strong> ${row.id}</p>
          <p><strong>Ward:</strong> ${row.ward}</p>
          <p><strong>Room:</strong> ${row.room}</p>
          <p><strong>Admit Date:</strong> ${row.admissionDate}</p>
        </div>
      `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#C40E0E",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Yes, delete it!",
      borderRadius: "15px",
    });

    if (result.isConfirmed) {
      if (row.uid && typeof row.uid === 'number') {
        try {
          const response = await fetch(`/api/inpatient/${row.uid}`, {
            method: "DELETE",
            headers: getAuthHeaders()
          });
          if (!response.ok) throw new Error("Failed to delete");
          
          Swal.fire({
            title: "Deleted!",
            text: "Inpatient record has been removed.",
            icon: "success",
            timer: 1500,
            showConfirmButton: false,
          });
        } catch (err) {
          console.error(err);
          Swal.fire("Error", "Failed to delete record from DB.", "error");
          return;
        }
      }

      setRows((prev) =>
        prev.filter(
          (x) =>
            !(
              (row.uid && x.uid === row.uid) ||
              (!row.uid &&
                x.id === row.id &&
                x.admissionDate === row.admissionDate &&
                x.dischargeDate === row.dischargeDate &&
                x.ward === row.ward &&
                x.room === row.room)
            )
        )
      );
    }
  };

  const clearAll = () => {
    setQuery("");
    setWardFilter("All");
    setRoomFilter("");
    setDateFilter("");
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="px-8 py-6">
        <h1 className="text-2xl font-bold text-gray-900">List Inpatients</h1>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-[280px]">
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search inpatient..."
                className="w-full rounded-lg border-[0.5px] border-[#1D242E] bg-[#E3EBF3] px-3 py-2 pr-10 text-sm outline-none placeholder:text-gray-500 focus:border-gray-300"
              />
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            </div>

            <button
              className="grid h-9 w-9 place-items-center rounded-md hover:bg-gray-50 cursor-pointer"
              title="Filter"
              onClick={() => setShowFilters((s) => !s)}
            >
              <Filter className="h-5 w-5 text-gray-700" />
            </button>
          </div>

          <button
            onClick={onAdd}
            className="inline-flex items-center gap-2 rounded-lg bg-[#53B4E4] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
          >
            <Plus className="h-4 w-4" strokeWidth={3.5} />
            Add Inpatient
          </button>
        </div>

        {showFilters && (
        <div className="mt-3 flex flex-wrap items-end gap-4">
          {/* Ward */}
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-gray-700">Ward</span>
            <select
              value={wardFilter}
              onChange={(e) => {
                setWardFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 min-w-[160px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none"
            >
              {WARDS.map((w) => (
                <option key={w} value={w}>
                  {w === "All" ? "All Wards" : `Ward ${w}`}
                </option>
              ))}
            </select>
          </div>

          {/* Room */}
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-gray-700">Room</span>
            <input
              placeholder="Room no"
              value={roomFilter}
              onChange={(e) => { setRoomFilter(e.target.value); setPage(1); }}
              className="h-9 w-[140px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none"
            />
          </div>

          {/* Admit Date */}
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-gray-700">
              Admit Date
            </span>
            <div className="relative">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
                className="h-9 w-[190px] rounded-lg border border-gray-200 bg-white px-3 pl-8 text-sm text-gray-700 outline-none appearance-none cursor-pointer"
              />
              <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            </div>
          </div>

          {/* Clear */}
          <button
            onClick={clearAll}
            className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}


        <div className="mt-4 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] pt-4">
          <div className="overflow-x-auto px-4">
            <div className="rounded-2xl bg-[#F1F1F1] px-4 py-3">
              <div className="grid grid-cols-[85px_1.2fr_1.2fr_1.5fr_1fr_70px_150px_150px_40px_60px] text-base font-semibold text-gray-800">
                <div>ID</div>
                <div>Name</div>
                <div>Doctor</div>
                <div>Diagnosis</div>
                <div className="text-left">Ward</div>
                <div className="text-center">Room</div>
                <div>Admission Date</div>
                <div>Discharge Date</div>
                <div className="text-center"></div>
                <div className="text-center"></div>
              </div>
            </div>

            <div className="pb-4">
              <div className="mt-2 space-y-3">
                {pagedRows.map((r, idx) => (
                  <div
                    key={r.uid ?? `${r.id}-${r.admissionDate}-${idx}`}
                    className="grid grid-cols-[85px_1.2fr_1.2fr_1.5fr_1fr_70px_150px_150px_40px_60px] items-center rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <div>{r.id}</div>
                    <div>{r.name}</div>
                    <div className="font-medium text-gray-700">{r.doctorName}</div>
                    <div>{r.diagnosis}</div>
                    <div className="whitespace-nowrap">{r.ward}</div>
                    <div className="text-center">{r.room}</div>
                    <div>{r.admissionDate}</div>
                    <div>{r.dischargeDate}</div>

                    <div className="flex items-center justify-center">
                      <button
                        onClick={() => setSelectedFeePatient(r)}
                        className={`${
                          (paymentStatusByPatient[getRowKey(r)] || r.paymentStatus || "Pending") === "Paid"
                            ? "text-[#53B4E4]"
                            : "text-gray-700"
                        } hover:opacity-80 cursor-pointer`}
                        title="View Fees"
                      >
                        <DollarSign size={16} />
                      </button>
                    </div>

                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => onEdit(r)}
                        className="text-[#E4A812] hover:opacity-80 cursor-pointer"
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => onDelete(r)}
                        className="text-[#C40E0E] hover:opacity-80 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}

                {pagedRows.length === 0 && (
                  <div className="py-10 text-center text-sm text-gray-500">
                    No inpatients found.
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                  title="Previous"
                  disabled={safePage === 1}
                >
                  <ChevronLeft className="h-4 w-4 text-gray-600" />
                </button>

                <div className="relative">
                  <button
                    className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                    onClick={() => setShowPageDropdown((prev) => !prev)}
                  >
                    Page {String(safePage).padStart(2, "0")}
                    <ChevronDown className="h-4 w-4 text-gray-600" />
                  </button>
                  {showPageDropdown && (
                    <div className="absolute right-0 bottom-full mb-1 w-28 rounded-md border border-gray-200 bg-white py-1 shadow-lg z-10 max-h-48 overflow-y-auto">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                        <button
                          key={p}
                          onClick={() => {
                            setPage(p);
                            setShowPageDropdown(false);
                          }}
                          className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 cursor-pointer ${
                            safePage === p ? "bg-gray-50 font-semibold text-[#53B4E4]" : "text-gray-700"
                          }`}
                        >
                          Page {String(p).padStart(2, "0")}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                  title="Next"
                  disabled={safePage === totalPages}
                >
                  <ChevronRight className="h-4 w-4 text-gray-600" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="h-6" />
      </div>

      {/* Fee Details Modal */}
      {selectedFeePatient && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
          <div className="relative w-full max-w-md max-h-[85vh] overflow-y-auto rounded-xl bg-white shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2 className="text-lg font-bold text-gray-900">
                Fee Details - {selectedFeePatient.name}
              </h2>
              <button
                onClick={() => setSelectedFeePatient(null)}
                className="text-gray-500 hover:text-gray-700 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="px-6 py-4">
              {/* Patient Info */}
              <div className="mb-4 rounded-lg bg-gray-50 p-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-gray-600">Patient ID</p>
                    <p className="font-semibold text-gray-900">{selectedFeePatient.id}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Ward / Room</p>
                    <p className="font-semibold text-gray-900">
                      {selectedFeePatient.ward} / {selectedFeePatient.room}
                    </p>
                  </div>
                </div>
              </div>

              {/* Room Fee */}
              <div className="mb-4">
                <h3 className="mb-3 font-semibold text-gray-900">Room Fee</h3>
                <div className="flex items-center justify-between rounded-lg bg-red-50 px-4 py-3">
                  <div>
                    <span className="text-gray-700">Ward Room Charges</span>
                    <p className="text-xs text-gray-500 mt-1">
                      {!selectedFeePatient.dischargeDate 
                        ? `- day (${roomChargeDetails.days} current)` 
                        : `${roomChargeDetails.days} day${roomChargeDetails.days > 1 ? 's' : ''}`
                      }
                    </p>
                  </div>
                  <span className="font-bold text-red-600">
                    Rs. {roomChargeDetails.total.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Doctor Visiting Fee */}
              <div className="mb-4">
                <h3 className="mb-3 font-semibold text-gray-900">Doctor Visiting Fee</h3>
                <div className="rounded-lg bg-gray-50 px-4 py-3 space-y-2">
                  <p className="text-xs text-gray-600">Doctor(s) and fee</p>
                  {doctorFeeItems.length > 0 ? (
                    doctorFeeItems.map((doc, idx) => (
                      <div key={`${doc.name}-${idx}`} className="flex items-center justify-between rounded-md bg-white px-3 py-2">
                        <span className="text-sm text-gray-800">{doc.name}</span>
                        <span className="text-sm font-semibold text-red-600">Rs. {doc.fee.toLocaleString()}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">No doctor details</p>
                  )}
                </div>
              </div>

              {/* Nursing Fee */}
              <div className="mb-4">
                <h3 className="mb-3 font-semibold text-gray-900">Nursing Fee</h3>
                <div className="rounded-lg bg-gray-50 px-4 py-3 space-y-2">
                  <p className="text-xs text-gray-600">Nurse(s) and fee</p>
                  {loadingNursingData ? (
                    <p className="text-sm text-gray-500 animate-pulse">Loading nursing visits...</p>
                  ) : groupedVisits.length > 0 ? (
                    groupedVisits.map((group) => (
                      <div key={`${group.visitType}-${group.nurseName}`} className="flex items-center justify-between rounded-md bg-white px-3 py-2">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-800">{group.visitType}</span>
                            {group.count > 1 && (
                              <span className="text-sm font-bold text-gray-400">× {group.count}</span>
                            )}
                          </div>
                          <span className="text-[10px] text-gray-500">{group.nurseName}</span>
                        </div>
                        <span className="text-sm font-semibold text-red-600">Rs. {group.totalFee.toLocaleString()}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">No nursing details</p>
                  )}
                </div>
              </div>

              {/* Lab & Extra Services */}
              <div className="mb-4">
                <h3 className="mb-3 font-semibold text-gray-900">Lab & Extra Services</h3>
                <div className="rounded-lg bg-gray-50 px-4 py-3 space-y-2">
                  <div>
                    <p className="text-xs text-gray-600">Lab Tests</p>
                    <div className="mt-2 space-y-1.5">
                      {labItems.length > 0 ? (
                        labItems.map((lab, idx) => (
                          <div key={`${lab.name}-${idx}`} className="flex items-center justify-between rounded-md bg-white px-3 py-2">
                            <span className="text-sm text-gray-800">{lab.name}</span>
                            <span className="text-sm font-semibold text-red-600">Rs. {lab.fee.toLocaleString()}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500">No lab tests</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 mt-2">Extra Services</p>
                    <div className="mt-2 space-y-1.5">
                      {loadingNursingData ? (
                         <p className="text-sm text-gray-500 animate-pulse">Loading extra services...</p>
                      ) : groupedServices.length > 0 ? (
                        groupedServices.map((group) => (
                          <div key={`${group.serviceType}-${group.nurseName}`} className="flex items-center justify-between rounded-md bg-white px-3 py-2">
                             <div className="flex flex-col">
                               <div className="flex items-center gap-2">
                                <span className="text-sm text-gray-800">{group.serviceType}</span>
                                {group.count > 1 && (
                                  <span className="text-sm font-bold text-gray-400">× {group.count}</span>
                                )}
                              </div>
                              <span className="text-[10px] text-gray-500">{group.nurseName}</span>
                            </div>
                            <span className="text-sm font-semibold text-red-600">Rs. {group.totalGroupPrice.toLocaleString()}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500">No extra services</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Total */}
              <div className="border-t border-gray-200 pt-4">
                <div className="rounded-lg bg-[#F1F1F1] px-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900">Total Amount</span>
                    <span className="text-2xl font-bold text-red-600">
                      Rs. 
                      {(
                        roomChargeDetails.total +
                        (selectedFeePatient.doctorDetails?.fee || 0) +
                        nursingVisits.reduce((sum, v) => sum + (v.fee || 0), 0) +
                        extraServices.reduce((sum, s) => sum + (s.totalPrice || 0), 0) +
                        (selectedFeePatient.labServices?.fee || 0)
                      ).toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <button
                    onClick={() => setSelectedFeePatient(null)}
                    className="h-9 flex-1 rounded-lg border border-gray-400 text-gray-700 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <select
                    value={paymentStatusByPatient[getRowKey(selectedFeePatient)] || selectedFeePatient.paymentStatus || "Pending"}
                    onChange={async (e) => {
                      const patientKey = getRowKey(selectedFeePatient);
                      const newStatus = e.target.value;
                      setPaymentStatusByPatient((prev) => ({
                        ...prev,
                        [patientKey]: newStatus,
                      }));

                      // Compute total and persist to backend
                      const total =
                        roomChargeDetails.total +
                        (selectedFeePatient.doctorDetails?.fee || 0) +
                        nursingVisits.reduce((sum, v) => sum + (v.fee || 0), 0) +
                        extraServices.reduce((sum, s) => sum + (s.totalPrice || 0), 0) +
                        (selectedFeePatient.labServices?.fee || 0);

                      if (selectedFeePatient.uid) {
                        try {
                          await fetch(`/api/inpatient/${selectedFeePatient.uid}/payment`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ paymentStatus: newStatus, totalAmount: total }),
                          });
                        } catch (err) {
                          console.error("Failed to update inpatient payment status:", err);
                        }
                      }
                    }}
                    className="h-9 flex-1 rounded-lg border border-[#53B4E4] bg-[#53B4E4] px-4 text-center text-sm font-semibold text-white outline-none cursor-pointer"
                    style={{ textAlignLast: "center" }}
                  >
                    <option value="Paid" className="text-center">Paid</option>
                    <option value="Pending" className="text-center">Pending</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl p-8 transform transition-all scale-100">
            <button
              onClick={() => setEditingRow(null)}
              className="absolute right-6 top-6 text-gray-400 hover:text-gray-600 transition cursor-pointer"
            >
              <X size={24} />
            </button>

            <h2 className="text-2xl font-bold text-gray-900 mb-8">Edit Inpatient</h2>
            
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Patient ID</label>
                  <input
                    value={editingRow.id}
                    disabled
                    className="w-full h-12 rounded-md border border-gray-200 bg-gray-50 px-4 text-gray-500 font-medium cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Patient Name</label>
                  <input
                    value={editingRow.name}
                    disabled
                    className="w-full h-12 rounded-md border border-gray-200 bg-gray-50 px-4 text-gray-500 font-medium cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Assigned Doctor <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search doctor"
                    value={searchTerm || editForm.doctorName}
                    onFocus={() => {
                      if (searchTerm) setShowDocs(true);
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchTerm(val);
                      setShowDocs(val.length > 0);
                      if (editForm.doctorName) handleEditChange("doctorName", "");
                    }}
                    onBlur={() => {
                      setTimeout(() => setShowDocs(false), 200);
                    }}
                    className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-4 outline-none focus:ring-2 focus:ring-blue-200"
                  />

                  {showDocs && searchTerm && (
                    <div className="absolute z-[60] mt-1 w-full max-h-40 overflow-y-auto rounded-md border border-gray-100 bg-white shadow-xl">
                      {filteredDoctors.length > 0 ? (
                        filteredDoctors.map((doc) => (
                          <div
                            key={doc.id}
                            onMouseDown={() => selectDoctor(doc)}
                            className="cursor-pointer px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors border-b border-gray-50 last:border-0"
                          >
                            <div className="font-semibold">{doc.name}</div>
                            <div className="text-xs text-gray-500">{doc.specialization || "General OPD"}</div>
                          </div>
                        ))
                      ) : (
                        <div className="px-4 py-3 text-sm text-gray-500 italic">
                          No doctors found
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Diagnosis <span className="text-red-500">*</span></label>
                <textarea
                  value={editForm.diagnosis}
                  onChange={(e) => handleEditChange("diagnosis", e.target.value)}
                  rows={2}
                  className="w-full rounded-md border border-gray-200 bg-[#E3EBF3] px-4 py-3 outline-none focus:ring-2 focus:ring-blue-200 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Ward <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <select
                      value={editForm.ward}
                      onChange={(e) => handleEditChange("ward", e.target.value)}
                      className="no-native-select w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-4 pr-10 outline-none focus:ring-2 focus:ring-blue-200"
                    >
                      <option value="" disabled>
                        {loadingWards ? "Loading..." : "Select ward"}
                      </option>
                      {wards.map((w) => (
                        <option key={w.id} value={w.name}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Room <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <select
                      value={editForm.room}
                      onChange={(e) => handleEditChange("room", e.target.value)}
                      className="no-native-select w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-4 pr-10 outline-none focus:ring-2 focus:ring-blue-200"
                    >
                      <option value="" disabled>Select room/bed</option>
                      {beds.map((b) => (
                        <option key={b.id} value={String(b.bedNumber)}>
                          Bed {b.bedNumber}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Admission Date <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <input
                      id="editAdmissionDate"
                      type="date"
                      value={editForm.admissionDate}
                      onChange={(e) => handleEditChange("admissionDate", e.target.value)}
                      className="no-native-picker w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-4 pr-12 outline-none focus:ring-2 focus:ring-blue-200"
                    />
                    <button
                      type="button"
                      onClick={() => document.getElementById("editAdmissionDate")?.showPicker?.()}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#53B4E4] hover:opacity-80 cursor-pointer"
                    >
                      <Calendar size={20} />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Discharge Date</label>
                  <div className="relative">
                    <input
                      id="editDischargeDate"
                      type="date"
                      value={editForm.dischargeDate}
                      onChange={(e) => handleEditChange("dischargeDate", e.target.value)}
                      className="no-native-picker w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-4 pr-12 outline-none focus:ring-2 focus:ring-blue-200"
                    />
                    <button
                      type="button"
                      onClick={() => document.getElementById("editDischargeDate")?.showPicker?.()}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#53B4E4] hover:opacity-80 cursor-pointer"
                    >
                      <Calendar size={20} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-10 flex items-center justify-end gap-4">
              <button
                onClick={() => setEditingRow(null)}
                className="h-10 px-6 rounded-lg border border-gray-400 text-gray-700 font-semibold hover:bg-gray-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
                className="h-10 px-8 rounded-lg bg-[#53B4E4] text-white font-semibold hover:opacity-90 shadow-lg shadow-blue-100 transition cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

