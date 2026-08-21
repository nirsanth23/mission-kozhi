import React, { useState, useEffect, useMemo } from "react";
import { 
  Truck, Users, Calendar, ClipboardList, Plus, Search, Filter, 
  Trash2, Edit, CheckCircle, XCircle, AlertTriangle, ShieldCheck, 
  MapPin, Clock, Eye, AlertCircle, CalendarDays, UserRound, ArrowRight,
  TrendingUp, Activity, FileText, Check, Upload, Trash, Phone, RotateCcw,
  ChevronLeft, ChevronRight
} from "lucide-react";
import customSwal from "../../../utils/customSwal.js";
import { 
  getVehicles, createVehicle, updateVehicle, deleteVehicle, getAvailableVehicles,
  getDrivers, createDriver, updateDriver, deleteDriver, getAvailableDrivers,
  getDriverShifts, createDriverShift, updateDriverShift, deleteDriverShift, getShiftsForDate,
  getBookings, createBooking, assignBooking, updateBookingStatus, cancelBooking, deleteBooking,
  uploadFile
} from "../services/ambulanceService";
import AdminConfirmModal from "../components/AdminConfirmModal";
import { createReceptionistNotification } from "../../receiptionist/services/receptionistNotificationService.js";

const validateAndFormatPhone = (phone) => {
  if (!phone) return null;
  const clean = phone.replace(/[\s\-\(\)]/g, "");
  const match = clean.match(/^(?:\+94|0)?(\d{9})$/);
  if (!match) return null;
  return "+94" + match[1];
};

const getLocalYYYYMMDD = (d = new Date()) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const date = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${date}`;
};

export default function AmbulanceManagement() {
  const [activeTab, setActiveTab] = useState("bookings");

  // --- State Variables ---
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [shifts, setShifts] = useState([]);

  const [loading, setLoading] = useState(false);

  // Filters & Pagination
  const [bookingFilterStatus, setBookingFilterStatus] = useState("");
  const [bookingFilterDate, setBookingFilterDate] = useState("");
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingPage, setBookingPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [vehicleFilterStatus, setVehicleFilterStatus] = useState("");
  const [driverFilterStatus, setDriverFilterStatus] = useState("");

  // Modals & Current Actions
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [currentBookingForAssign, setCurrentBookingForAssign] = useState(null);
  const [availableVehicles, setAvailableVehicles] = useState([]);
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [selectedAssignVehicle, setSelectedAssignVehicle] = useState("");
  const [selectedAssignDriver, setSelectedAssignDriver] = useState("");

  const [isNewBookingModalOpen, setIsNewBookingModalOpen] = useState(false);
  const [isNewVehicleModalOpen, setIsNewVehicleModalOpen] = useState(false);
  const [isNewDriverModalOpen, setIsNewDriverModalOpen] = useState(false);
  const [isNewShiftModalOpen, setIsNewShiftModalOpen] = useState(false);
  const [isQuickShift, setIsQuickShift] = useState(false);
  const [cancelBookingTarget, setCancelBookingTarget] = useState(null);
  const [deleteBookingTarget, setDeleteBookingTarget] = useState(null);
  const [deleteShiftTarget, setDeleteShiftTarget] = useState(null);

  // Edit Vehicle States
  const [isEditVehicleModalOpen, setIsEditVehicleModalOpen] = useState(false);
  const [currentVehicleForEdit, setCurrentVehicleForEdit] = useState(null);
  const [editVehicleData, setEditVehicleData] = useState({
    plateNumber: "",
    vehicleType: "Basic Life Support (BLS)",
    model: "",
    capacity: 1,
    imageUrl: "",
    fitnessCertExpiry: "",
    insuranceExpiry: "",
    lastServiceDate: ""
  });

  // Driver Details States
  const [isDriverDetailModalOpen, setIsDriverDetailModalOpen] = useState(false);
  const [currentDriverForDetail, setCurrentDriverForDetail] = useState(null);
  const [driverDetailShifts, setDriverDetailShifts] = useState([]);
  const [driverDetailBookings, setDriverDetailBookings] = useState([]);

  const localDateTimeMin = useMemo(() => {
    const tzoffset = (new Date()).getTimezoneOffset() * 60000;
    return (new Date(Date.now() - tzoffset)).toISOString().slice(0, 16);
  }, []);

  const todayDateStr = useMemo(() => {
    return getLocalYYYYMMDD(new Date());
  }, []);

  const [bookingCountryCode, setBookingCountryCode] = useState("+94");
  const [bookingPhoneDigits, setBookingPhoneDigits] = useState("");
  const [driverCountryCode, setDriverCountryCode] = useState("+94");
  const [driverPhoneDigits, setDriverPhoneDigits] = useState("");

  const formatFullPhoneNumber = (countryCode, digits) => {
    if (!digits) return "";
    const cleanDigits = digits.startsWith("0") ? digits.slice(1) : digits;
    return countryCode + cleanDigits;
  };

  const validatePhoneDigits = (countryCode, digits) => {
    const cleanDigits = digits.startsWith("0") ? digits.slice(1) : digits;
    if (countryCode === "+94") {
      return cleanDigits.length === 9;
    }
    return cleanDigits.length >= 7 && cleanDigits.length <= 10;
  };

  // Form states
  const [newBookingData, setNewBookingData] = useState({
    patientName: "",
    patientId: "",
    pickupLocation: "",
    emergencyLevel: "Normal",
    requestedBy: "Admin",
    scheduledTime: "",
    vehicleId: "",
    driverId: ""
  });

  const [newBookingAvailableVehicles, setNewBookingAvailableVehicles] = useState([]);
  const [newBookingAvailableDrivers, setNewBookingAvailableDrivers] = useState([]);

  const [newVehicleData, setNewVehicleData] = useState({
    plateNumber: "",
    vehicleType: "Basic Life Support (BLS)",
    model: "",
    capacity: 1,
    imageUrl: "",
    fitnessCertExpiry: "",
    insuranceExpiry: "",
    lastServiceDate: ""
  });

  const [newDriverData, setNewDriverData] = useState({
    fullName: "",
    contactNumber: "",
    licenseNumber: "",
    licenseExpiry: "",
    licenseDocUrl: "",
    profileImageUrl: ""
  });

  const [newShiftData, setNewShiftData] = useState({
    driverId: "",
    shiftDate: "",
    startTime: "08:00",
    endTime: "16:00"
  });

  // Upload progress indicators
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadingProfile, setUploadingProfile] = useState(false);

  // Shift Calendar Date Offset
  const [weekOffset, setWeekOffset] = useState(0);

  // --- Initial Data Load ---
  useEffect(() => {
    fetchBookings();
    fetchVehicles();
    fetchDrivers();
  }, []);

  useEffect(() => {
    if (activeTab === "shifts") {
      fetchShiftsForWeek();
    }
  }, [activeTab, weekOffset]);

  useEffect(() => {
    if (isNewBookingModalOpen) {
      const bTime = newBookingData.scheduledTime || localDateTimeMin;
      const dateObj = new Date(bTime);
      const date = getLocalYYYYMMDD(dateObj);
      const pad = (num) => String(num).padStart(2, "0");
      const startTime = `${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
      
      const endDateObj = new Date(dateObj.getTime() + 2 * 60 * 60 * 1000);
      const endTime = `${pad(endDateObj.getHours())}:${pad(endDateObj.getMinutes())}`;

      Promise.all([
        getAvailableVehicles(date, startTime, endTime).catch(() => ({ data: vehicles.filter(v => v.status === "Active") })),
        getAvailableDrivers(date, startTime, endTime).catch(() => ({ data: drivers.filter(d => d.status === "Active") }))
      ]).then(([vRes, dRes]) => {
        setNewBookingAvailableVehicles(vRes.data && vRes.data.length > 0 ? vRes.data : vehicles.filter(v => v.status === "Active"));
        setNewBookingAvailableDrivers(dRes.data && dRes.data.length > 0 ? dRes.data : drivers.filter(d => d.status === "Active"));
      });
    }
  }, [isNewBookingModalOpen, newBookingData.scheduledTime, vehicles, drivers, localDateTimeMin]);

  // --- API Integrations ---

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await getBookings(bookingFilterStatus, bookingFilterDate);
      setBookings(res.data || []);
    } catch (err) {
      console.error(err);
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchVehicles = async () => {
    try {
      const res = await getVehicles(vehicleFilterStatus);
      setVehicles(res.data || []);
    } catch (err) {
      console.error(err);
      setVehicles([]);
    }
  };

  const fetchDrivers = async () => {
    try {
      const res = await getDrivers(driverFilterStatus);
      setDrivers(res.data || []);
    } catch (err) {
      console.error(err);
      setDrivers([]);
    }
  };

  // Helper to generate the week dates
  const weekDays = useMemo(() => {
    const today = new Date();
    const current = new Date(today.getFullYear(), today.getMonth(), today.getDate() + weekOffset * 7);
    const dayOfWeek = current.getDay(); // 0 is Sunday
    const startOfWeek = new Date(current);
    // Align to Monday
    const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startOfWeek.setDate(current.getDate() - diff);

    const days = [];
    const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      days.push({
        name: dayNames[i],
        dateString: getLocalYYYYMMDD(d),
        dateLabel: d.getDate(),
        fullDate: d
      });
    }
    return days;
  }, [weekOffset]);

  const fetchShiftsForWeek = async () => {
    try {
      // Gather shifts for all days in current view
      const allShifts = [];
      for (const day of weekDays) {
        const res = await getShiftsForDate(day.dateString);
        if (res.data && res.data.length > 0) {
          allShifts.push(...res.data);
        }
      }
      setShifts(allShifts);
    } catch (err) {
      console.error(err);
      setShifts([]);
    }
  };

  // Triggered when opening Assignment modal
  const openAssignModal = async (booking) => {
    setCurrentBookingForAssign(booking);
    setIsAssignModalOpen(true);
    setSelectedAssignVehicle("");
    setSelectedAssignDriver("");
    setAvailableVehicles([]);
    setAvailableDrivers([]);

    // Determine booking date/time parameters for available searches
    const bTime = booking.scheduledTime || booking.bookingTime;
    const dateObj = new Date(bTime);
    const date = getLocalYYYYMMDD(dateObj);
    const pad = (num) => String(num).padStart(2, "0");
    const startTime = `${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
    
    // Add 2 hours for end time
    const endDateObj = new Date(dateObj.getTime() + 2 * 60 * 60 * 1000);
    const endTime = `${pad(endDateObj.getHours())}:${pad(endDateObj.getMinutes())}`;

    try {
      const [vehiclesRes, driversRes] = await Promise.all([
        getAvailableVehicles(date, startTime, endTime),
        getAvailableDrivers(date, startTime, endTime)
      ]);
      setAvailableVehicles(vehiclesRes.data && vehiclesRes.data.length > 0 ? vehiclesRes.data : vehicles.filter(v => v.status === "Active"));
      setAvailableDrivers(driversRes.data && driversRes.data.length > 0 ? driversRes.data : drivers.filter(d => d.status === "Active"));
    } catch (err) {
      console.error(err);
      setAvailableVehicles(vehicles.filter(v => v.status === "Active"));
      setAvailableDrivers(drivers.filter(d => d.status === "Active"));
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAssignVehicle || !selectedAssignDriver) {
      customSwal.error("Please select both a vehicle and an available driver");
      return;
    }
    try {
      await assignBooking(currentBookingForAssign.id, Number(selectedAssignVehicle), Number(selectedAssignDriver));
      customSwal.success("Ambulance and driver assigned successfully.");
      setIsAssignModalOpen(false);
      fetchBookings();
    } catch (err) {
      const errMsg = err.response?.data?.error || "Failed to assign booking";
      customSwal.error(errMsg);
    }
  };

  // Create Booking
  const handleCreateBooking = async (e) => {
    e.preventDefault();
    
    // Validate phone digits
    if (!validatePhoneDigits(bookingCountryCode, bookingPhoneDigits)) {
      if (bookingCountryCode === "+94") {
        customSwal.error("Contact number must be exactly 9 digits (or 10 digits starting with 0).");
      } else {
        customSwal.error("Please enter a valid phone number (7 to 10 digits).");
      }
      return;
    }

    const fullPhone = formatFullPhoneNumber(bookingCountryCode, bookingPhoneDigits);

    // Check duplicate contact number in active bookings
    const activeBookings = bookings.filter(b => b.status !== "Completed" && b.status !== "Cancelled");
    const hasDuplicateBooking = activeBookings.some(b => {
      return b.contactNumber === fullPhone;
    });
    if (hasDuplicateBooking) {
      customSwal.error("An active ambulance request with this contact number already exists.");
      return;
    }

    // Validate scheduled date/time (not in the past)
    if (newBookingData.scheduledTime) {
      const now = new Date();
      const selectedDate = new Date(newBookingData.scheduledTime);
      if (selectedDate < now) {
        customSwal.error("Scheduled date/time cannot be in the past.");
        return;
      }
    }

    try {
      const data = {
        ...newBookingData,
        destination: "Hospital",
        contactNumber: fullPhone,
        vehicleId: newBookingData.vehicleId ? Number(newBookingData.vehicleId) : null,
        driverId: newBookingData.driverId ? Number(newBookingData.driverId) : null
      };
      if (!data.scheduledTime) {
        data.scheduledTime = null;
      } else {
        // format to ISO local date time
        const dObj = new Date(data.scheduledTime);
        const year = dObj.getFullYear();
        const month = String(dObj.getMonth() + 1).padStart(2, "0");
        const dayVal = String(dObj.getDate()).padStart(2, "0");
        const hours = String(dObj.getHours()).padStart(2, "0");
        const minutes = String(dObj.getMinutes()).padStart(2, "0");
        const seconds = String(dObj.getSeconds()).padStart(2, "0");
        data.scheduledTime = `${year}-${month}-${dayVal}T${hours}:${minutes}:${seconds}`;
      }
      await createBooking(data);
      customSwal.success("Ambulance request booked successfully.");
      setIsNewBookingModalOpen(false);
      setNewBookingData({
        patientName: "",
        patientId: "",
        pickupLocation: "",
        emergencyLevel: "Normal",
        requestedBy: "Admin",
        scheduledTime: "",
        vehicleId: "",
        driverId: ""
      });
      setBookingCountryCode("+94");
      setBookingPhoneDigits("");
      fetchBookings();
    } catch (err) {
      customSwal.error("Failed to create booking");
    }
  };

  // Create Vehicle
  const handleCreateVehicle = async (e) => {
    e.preventDefault();
    try {
      await createVehicle(newVehicleData);
      customSwal.success("New vehicle added to the fleet.");
      setIsNewVehicleModalOpen(false);
      setNewVehicleData({
        plateNumber: "",
        vehicleType: "Basic Life Support (BLS)",
        model: "",
        capacity: 1,
        imageUrl: "",
        fitnessCertExpiry: "",
        insuranceExpiry: "",
        lastServiceDate: ""
      });
      fetchVehicles();
    } catch (err) {
      const msg = err.response?.data?.error || "Failed to add vehicle";
      customSwal.error(msg);
    }
  };

  // Create Driver
  const handleCreateDriver = async (e) => {
    e.preventDefault();
    
    // Validate phone digits
    if (!validatePhoneDigits(driverCountryCode, driverPhoneDigits)) {
      if (driverCountryCode === "+94") {
        customSwal.error("Contact number must be exactly 9 digits (or 10 digits starting with 0).");
      } else {
        customSwal.error("Please enter a valid phone number (7 to 10 digits).");
      }
      return;
    }

    const fullPhone = formatFullPhoneNumber(driverCountryCode, driverPhoneDigits);

    // Check duplicate contact number in drivers registry
    const hasDuplicateDriver = drivers.some(d => {
      return d.contactNumber === fullPhone;
    });
    if (hasDuplicateDriver) {
      customSwal.error("A driver with this contact number is already registered.");
      return;
    }

    // Validate license expiry date (future dates only)
    const todayStr = getLocalYYYYMMDD(new Date());
    if (newDriverData.licenseExpiry < todayStr) {
      customSwal.error("License expiry date cannot be in the past.");
      return;
    }

    try {
      const payload = { ...newDriverData, contactNumber: fullPhone };
      await createDriver(payload);
      customSwal.success("New driver registered in the system.");
      setIsNewDriverModalOpen(false);
      setNewDriverData({
        fullName: "",
        contactNumber: "",
        licenseNumber: "",
        licenseExpiry: "",
        licenseDocUrl: "",
        profileImageUrl: ""
      });
      setDriverCountryCode("+94");
      setDriverPhoneDigits("");
      fetchDrivers();
    } catch (err) {
      const msg = err.response?.data?.error || "Failed to register driver";
      customSwal.error(msg);
    }
  };

  // Create Shift
  const handleCreateShift = async (e) => {
    e.preventDefault();
    if (!newShiftData.driverId || !newShiftData.shiftDate) {
      customSwal.error("Driver and Shift Date are required");
      return;
    }

    const todayStr = getLocalYYYYMMDD(new Date());
    if (newShiftData.shiftDate < todayStr) {
      customSwal.error("Shift date cannot be in the past.");
      return;
    }

    try {
      const payload = {
        shiftDate: newShiftData.shiftDate,
        startTime: newShiftData.startTime + ":00",
        endTime: newShiftData.endTime + ":00"
      };
      await createDriverShift(Number(newShiftData.driverId), payload);
      customSwal.success("Shift scheduled successfully.");
      setIsNewShiftModalOpen(false);
      fetchShiftsForWeek();
    } catch (err) {
      const msg = err.response?.data?.error || "Failed to schedule shift";
      customSwal.error(msg);
    }
  };

  // Edit Vehicle Handlers
  const openEditVehicleModal = (vehicle) => {
    setCurrentVehicleForEdit(vehicle);
    setEditVehicleData({
      plateNumber: vehicle.plateNumber,
      vehicleType: vehicle.vehicleType,
      model: vehicle.model || "",
      capacity: vehicle.capacity || 1,
      imageUrl: vehicle.imageUrl || "",
      fitnessCertExpiry: vehicle.fitnessCertExpiry || "",
      insuranceExpiry: vehicle.insuranceExpiry || "",
      lastServiceDate: vehicle.lastServiceDate || ""
    });
    setIsEditVehicleModalOpen(true);
  };

  const handleEditVehicleSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateVehicle(currentVehicleForEdit.id, editVehicleData);
      customSwal.success("Vehicle details updated successfully.");
      setIsEditVehicleModalOpen(false);
      fetchVehicles();
    } catch (err) {
      const msg = err.response?.data?.error || "Failed to update vehicle";
      customSwal.error(msg);
    }
  };

  // Driver Details Handler
  const openDriverDetailModal = async (driver) => {
    setCurrentDriverForDetail(driver);
    setIsDriverDetailModalOpen(true);
    setDriverDetailShifts([]);
    setDriverDetailBookings([]);

    try {
      // Fetch shifts
      const shiftsRes = await getDriverShifts(driver.id);
      setDriverDetailShifts(shiftsRes.data || []);

      // Filter bookings for this driver
      const bookingsForDriver = bookings.filter(b => b.driverId === driver.id);
      setDriverDetailBookings(bookingsForDriver);
    } catch (err) {
      console.error(err);
      setDriverDetailShifts([]);
      setDriverDetailBookings(bookings.filter(b => b.driverId === driver.id));
    }
  };

  // Booking Status Flow Updates
  const handleStatusUpdate = async (id, currentStatus, nextStatus) => {
    if (nextStatus === "Cancelled") {
      setCancelBookingTarget(id);
      return;
    }

    try {
      await updateBookingStatus(id, nextStatus);
      customSwal.success(`Booking status advanced to ${nextStatus}`);
      fetchBookings();
    } catch (err) {
      const msg = err.response?.data?.error || "Invalid status transition";
      customSwal.error(msg);
    }
  };

  const executeCancelBooking = async (reason) => {
    if (!cancelBookingTarget) return;
    const id = cancelBookingTarget;
    setCancelBookingTarget(null);

    try {
      await cancelBooking(id, reason);
      customSwal.success("Booking has been cancelled.");
      fetchBookings();
    } catch (err) {
      customSwal.error("Failed to cancel booking");
    }
  };

  // Deleting Booking
  const handleDeleteBooking = (id) => {
    setDeleteBookingTarget(id);
  };

  const executeDeleteBooking = async () => {
    if (!deleteBookingTarget) return;
    const id = deleteBookingTarget;
    setDeleteBookingTarget(null);

    try {
      await deleteBooking(id);
      customSwal.success("Booking deleted.");
      fetchBookings();
    } catch (err) {
      const msg = err.response?.data?.error || "Failed to delete booking";
      customSwal.error(msg);
    }
  };

  // Suspend/Reactivate Driver
  const toggleDriverStatus = async (driver, targetStatus) => {
    try {
      const updated = { ...driver, status: targetStatus };
      await updateDriver(driver.id, updated);
      customSwal.success(`Driver status set to ${targetStatus}`);
      fetchDrivers();
    } catch (err) {
      customSwal.error("Failed to update driver status");
    }
  };

  // Maintenance Status Update for Vehicle
  const toggleVehicleStatus = async (vehicle, targetStatus) => {
    try {
      const updated = { ...vehicle, status: targetStatus };
      if (vehicle.status === "Under Maintenance" && targetStatus === "Active") {
        updated.lastServiceDate = getLocalYYYYMMDD(new Date());
      }
      await updateVehicle(vehicle.id, updated);
      customSwal.success(`Vehicle status set to ${targetStatus}`);
      fetchVehicles();
    } catch (err) {
      customSwal.error("Failed to update vehicle status");
    }
  };

  // Delete Driver Shift
  const handleDeleteShift = (driverId, shiftId) => {
    setDeleteShiftTarget({ driverId, shiftId });
  };

  const executeDeleteShift = async () => {
    if (!deleteShiftTarget) return;
    const { driverId, shiftId } = deleteShiftTarget;
    setDeleteShiftTarget(null);

    try {
      await deleteDriverShift(driverId, shiftId);
      customSwal.success("Shift has been deleted.");
      fetchShiftsForWeek();
    } catch (err) {
      customSwal.error("Failed to delete shift");
    }
  };

  // File Upload Handlers
  const handleFileUpload = async (e, type, setterName) => {
    const file = e.target.files[0];
    if (!file) return;

    if (setterName === "vehicle") {
      setUploadingImage(true);
      try {
        const res = await uploadFile(file, type);
        setNewVehicleData(prev => ({ ...prev, imageUrl: res.url }));
        customSwal.success("Vehicle photo uploaded successfully");
      } catch (err) {
        customSwal.error("Upload failed");
      } finally {
        setUploadingImage(false);
      }
    } else if (setterName === "editVehicle") {
      setUploadingImage(true);
      try {
        const res = await uploadFile(file, type);
        setEditVehicleData(prev => ({ ...prev, imageUrl: res.url }));
        customSwal.success("Vehicle photo uploaded successfully");
      } catch (err) {
        customSwal.error("Upload failed");
      } finally {
        setUploadingImage(false);
      }
    } else if (setterName === "driverDoc") {
      setUploadingDoc(true);
      try {
        const res = await uploadFile(file, type);
        setNewDriverData(prev => ({ ...prev, licenseDocUrl: res.url }));
        customSwal.success("Driver license document uploaded");
      } catch (err) {
        customSwal.error("Upload failed");
      } finally {
        setUploadingDoc(false);
      }
    } else if (setterName === "driverProfile") {
      setUploadingProfile(true);
      try {
        const res = await uploadFile(file, type);
        setNewDriverData(prev => ({ ...prev, profileImageUrl: res.url }));
        customSwal.success("Driver profile photo uploaded");
      } catch (err) {
        customSwal.error("Upload failed");
      } finally {
        setUploadingProfile(false);
      }
    }
  };

  // --- Expiry Warning Badges ---
  const getExpiryBadge = (dateStr) => {
    if (!dateStr) return null;
    const expiry = new Date(dateStr);
    const today = new Date();
    today.setHours(0,0,0,0);
    expiry.setHours(0,0,0,0);
    
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">
          <AlertCircle size={10} /> Expired ({dateStr})
        </span>
      );
    } else if (diffDays <= 30) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200 animate-pulse">
          <AlertTriangle size={10} /> Expiring ({dateStr})
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
          Valid ({dateStr})
        </span>
      );
    }
  };

  // --- Filtering & Sorting Compute ---

  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      const matchSearch = 
        b.patientName.toLowerCase().includes(bookingSearch.toLowerCase()) ||
        b.pickupLocation.toLowerCase().includes(bookingSearch.toLowerCase()) ||
        (b.patientId && b.patientId.toLowerCase().includes(bookingSearch.toLowerCase()));
      return matchSearch;
    });
  }, [bookings, bookingSearch]);

  const paginatedBookings = useMemo(() => {
    const start = (bookingPage - 1) * itemsPerPage;
    return filteredBookings.slice(start, start + itemsPerPage);
  }, [filteredBookings, bookingPage]);

  const bookingStats = useMemo(() => {
    const stats = { requested: 0, active: 0, completed: 0, cancelled: 0 };
    bookings.forEach(b => {
      if (b.status === "Requested") stats.requested++;
      else if (["Assigned", "Dispatched", "On the Way", "Arrived"].includes(b.status)) stats.active++;
      else if (b.status === "Completed") stats.completed++;
      else if (b.status === "Cancelled") stats.cancelled++;
    });
    return stats;
  }, [bookings]);

  // Determine next forward status
  const getNextStatus = (current) => {
    if (current === "Requested") return "Dispatched";
    if (current === "Assigned") return "Dispatched";
    if (current === "Dispatched") return "On the Way";
    if (current === "On the Way") return "Arrived";
    if (current === "Arrived") return "Completed";
    return null;
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "Requested": return "bg-blue-50 text-blue-700 border-blue-200";
      case "Assigned": return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "Dispatched": return "bg-orange-50 text-orange-700 border-orange-200";
      case "On the Way": return "bg-amber-50 text-amber-700 border-amber-200 animate-pulse";
      case "Arrived": return "bg-cyan-50 text-cyan-700 border-cyan-200";
      case "Completed": return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Cancelled": return "bg-rose-50 text-rose-700 border-rose-200";
      default: return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="min-h-screen bg-[#f2f7ff] p-6 text-slate-800">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#061E8A] flex items-center gap-2">
            <Truck className="text-[#061E8A]" />
            Ambulance Fleet & Emergency Services
          </h1>
          <p className="text-xs text-slate-500 font-semibold mt-1">
            Real-time status tracking, driver registries, shift calendars, and vehicle availability dispatch management.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          {activeTab === "bookings" && (
            <button 
              onClick={() => setIsNewBookingModalOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Plus size={14} />
              <span>Request Ambulance</span>
            </button>
          )}
          {activeTab === "fleet" && (
            <button 
              onClick={() => setIsNewVehicleModalOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Plus size={14} />
              <span>Add Vehicle</span>
            </button>
          )}
          {activeTab === "drivers" && (
            <button 
              onClick={() => setIsNewDriverModalOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Plus size={14} />
              <span>Register Driver</span>
            </button>
          )}
          {activeTab === "shifts" && (
            <button 
              onClick={() => {
                setNewShiftData({
                  driverId: "",
                  shiftDate: "",
                  startTime: "08:00",
                  endTime: "16:00"
                });
                setIsQuickShift(false);
                setIsNewShiftModalOpen(true);
              }}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Plus size={14} />
              <span>Schedule Shift</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Sub-navigation */}
      <div className="flex border-b border-slate-200 mb-6 gap-2">
        <button
          onClick={() => setActiveTab("bookings")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all border-b-2 ${
            activeTab === "bookings"
              ? "border-[#061E8A] text-[#061E8A]"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <ClipboardList size={15} /> Bookings Operations
        </button>
        <button
          onClick={() => setActiveTab("fleet")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all border-b-2 ${
            activeTab === "fleet"
              ? "border-[#061E8A] text-[#061E8A]"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Truck size={15} /> Vehicle Fleet
        </button>
        <button
          onClick={() => setActiveTab("drivers")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all border-b-2 ${
            activeTab === "drivers"
              ? "border-[#061E8A] text-[#061E8A]"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Users size={15} /> Driver Registry
        </button>
        <button
          onClick={() => setActiveTab("shifts")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all border-b-2 ${
            activeTab === "shifts"
              ? "border-[#061E8A] text-[#061E8A]"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <CalendarDays size={15} /> Shift Scheduling
        </button>
      </div>

      {/* TABS BODIES */}
      {activeTab === "bookings" && (
        <div>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                <Clock size={18} />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Requested</span>
                <span className="text-xl font-black text-slate-700">{bookingStats.requested}</span>
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 animate-pulse">
                <Activity size={18} />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Trips</span>
                <span className="text-xl font-black text-slate-700">{bookingStats.active}</span>
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <CheckCircle size={18} />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completed</span>
                <span className="text-xl font-black text-slate-700">{bookingStats.completed}</span>
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
                <XCircle size={18} />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Cancelled</span>
                <span className="text-xl font-black text-slate-700">{bookingStats.cancelled}</span>
              </div>
            </div>
          </div>

          {/* Filtering Controls */}
          <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-sm mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex flex-wrap gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:flex-none md:w-64">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
                <input
                  type="text"
                  placeholder="Search patient, location..."
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                />
              </div>

              <select
                value={bookingFilterStatus}
                onChange={(e) => {
                  setBookingFilterStatus(e.target.value);
                  setBookingPage(1);
                }}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="Requested">Requested</option>
                <option value="Assigned">Assigned</option>
                <option value="Dispatched">Dispatched</option>
                <option value="On the Way">On the Way</option>
                <option value="Arrived">Arrived</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>

              <input
                type="date"
                value={bookingFilterDate}
                onChange={(e) => {
                  setBookingFilterDate(e.target.value);
                  setBookingPage(1);
                }}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none cursor-pointer"
              />
            </div>

            <button
              onClick={() => {
                setBookingFilterStatus("");
                setBookingFilterDate("");
                setBookingSearch("");
                setBookingPage(1);
                fetchBookings();
              }}
              className="text-slate-500 hover:text-[#061E8A] text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={12} /> Reset Filters
            </button>
          </div>

          {/* Bookings Table */}
          <div className="bg-white border border-gray-150 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto max-h-[550px] overflow-y-auto table-container">
              <table className="w-full text-left border-collapse table-auto">
                <thead>
                  <tr className="bg-[#061E8A] text-white">
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[15%] whitespace-nowrap">Patient Details</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[21%] whitespace-nowrap">Location</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[10%] whitespace-nowrap">Urgency & Source</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[11%] whitespace-nowrap">Vehicle Assignment</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[11%] whitespace-nowrap">Driver Assignment</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[11%] whitespace-nowrap">Booking Time</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[7%] whitespace-nowrap">Status</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-right w-[14%] whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr>
                      <td colSpan="8" className="p-8 text-center text-slate-400 font-semibold">
                        <Activity className="animate-spin inline mr-2 text-[#061E8A]" size={16} />
                        Loading bookings...
                      </td>
                    </tr>
                  ) : paginatedBookings.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="p-8 text-center text-slate-400 font-semibold">
                        No bookings matching filter constraints.
                      </td>
                    </tr>
                  ) : (
                    paginatedBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/50 transition-colors border-b border-slate-100">
                        <td className="py-1.5 px-2.5 text-[11px]">
                          <span className="font-extrabold text-slate-800 block truncate" title={b.patientName}>{b.patientName}</span>
                          <span className="text-[10px] text-slate-400 font-bold block mt-0.5">
                            ID: {b.patientId || "Guest"} • <Phone size={10} className="inline text-slate-400" /> {b.contactNumber}
                          </span>
                        </td>
                        <td className="py-1.5 px-2.5 text-[11px]">
                          <div className="flex flex-col gap-0.5">
                            <span className="flex items-center gap-1 font-bold text-slate-700" title={b.pickupLocation}>
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                              <span className="truncate block max-w-[180px]">{b.pickupLocation}</span>
                            </span>
                          </div>
                        </td>
                        <td className="py-1.5 px-2.5 text-[11px]">
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            b.emergencyLevel === "Critical" ? "bg-red-50 text-red-700 border border-red-100" :
                            b.emergencyLevel === "Urgent" ? "bg-amber-50 text-amber-700 border border-amber-100" : "bg-blue-50 text-blue-700 border border-blue-100"
                          }`}>
                            {b.emergencyLevel}
                          </span>
                          <span className="text-[10px] text-slate-400 block font-bold mt-1">By: {b.requestedBy}</span>
                        </td>
                        <td className="py-1.5 px-2.5 text-[11px]">
                          {b.vehicle ? (
                            <div className="flex items-center gap-1.5">
                              {b.vehicle.imageUrl && (
                                <img src={b.vehicle.imageUrl} className="w-6 h-6 object-cover rounded-md" />
                              )}
                              <div>
                                <span className="font-extrabold text-slate-850 block">{b.vehicle.plateNumber}</span>
                                <span className="text-[10px] text-slate-400 block font-semibold">{b.vehicle.model}</span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-455 font-bold italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-1.5 px-2.5 text-[11px]">
                          {b.driver ? (
                            <div className="flex items-center gap-1.5">
                              {b.driver.profileImageUrl ? (
                                <img src={b.driver.profileImageUrl} className="w-6 h-6 object-cover rounded-full" />
                              ) : (
                                <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-400"><UserRound size={12} /></div>
                              )}
                              <div>
                                <button
                                  type="button"
                                  onClick={() => openDriverDetailModal(b.driver)}
                                  className="font-extrabold text-[#061E8A] hover:underline block text-left cursor-pointer"
                                >
                                  {b.driver.fullName}
                                </button>
                                <span className="text-[10px] text-slate-400 block font-semibold">{b.driver.contactNumber}</span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-455 font-bold italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-1.5 px-2.5 text-[10.5px] font-mono text-slate-600">
                          {b.scheduledTime ? (
                            <div>
                              <span className="text-[#061E8A] font-bold block text-[10px]">Scheduled</span>
                              <span>{new Date(b.scheduledTime).toLocaleString()}</span>
                            </div>
                          ) : (
                            <div>
                              <span className="text-slate-400 block font-bold text-[10px]">Immediate</span>
                              <span>{new Date(b.bookingTime).toLocaleString()}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-1.5 px-2.5 text-[11px]">
                          <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-black uppercase ${getStatusBadgeClass(b.status)}`}>
                            {b.status === "Out of Service" ? "Inactive" : b.status}
                          </span>
                          {b.status === "Cancelled" && b.cancellationReason && (
                            <span className="block text-[9px] text-red-500 font-medium mt-1 truncate max-w-[120px]" title={b.cancellationReason}>
                              Reason: {b.cancellationReason}
                            </span>
                          )}
                        </td>
                        <td className="py-1.5 px-2.5 text-right">
                          <div className="flex justify-end gap-1.5">
                            {/* Status Progression Dropdown */}
                            {getNextStatus(b.status) && (
                              <button
                                onClick={() => handleStatusUpdate(b.id, b.status, getNextStatus(b.status))}
                                className="w-[110px] justify-center bg-[#061E8A] hover:bg-[#04155f] text-white font-bold text-[10px] py-1 px-2 rounded-lg flex items-center gap-1 cursor-pointer"
                              >
                                <ArrowRight size={12} /> To {getNextStatus(b.status)}
                              </button>
                            )}

                            {/* Cancel Button */}
                            {!["Completed", "Cancelled"].includes(b.status) && (
                              <button
                                onClick={() => handleStatusUpdate(b.id, b.status, "Cancelled")}
                                className="w-[110px] justify-center bg-red-500 hover:bg-red-600 text-white font-bold text-[10px] py-1 px-2 rounded-lg flex items-center gap-1 cursor-pointer"
                              >
                                <XCircle size={12} /> Cancel
                              </button>
                            )}

                            {/* Delete Button */}
                            {["Requested", "Cancelled"].includes(b.status) && (
                              <button
                                onClick={() => handleDeleteBooking(b.id)}
                                className="bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-red-650 font-bold h-[26px] w-[26px] rounded-lg cursor-pointer flex items-center justify-center"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-3.5 border-t border-slate-150 flex justify-between items-center bg-gray-50/50 select-none">
              <div className="flex items-center gap-3.5">
                <span className="text-[11px] text-gray-500 font-medium">
                  Showing {filteredBookings.length === 0 ? 0 : (bookingPage - 1) * itemsPerPage + 1}-
                  {Math.min(bookingPage * itemsPerPage, filteredBookings.length)} of {filteredBookings.length} entries
                </span>

                {/* Page Size Selector */}
                <div className="flex items-center gap-1 text-[11px] text-gray-500">
                  <span>Show</span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value));
                      setBookingPage(1);
                    }}
                    className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[11.5px] font-bold focus:outline-none"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                  <span>entries</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Prev Button */}
                <button
                  onClick={() => setBookingPage((p) => Math.max(1, p - 1))}
                  disabled={bookingPage === 1 || loading}
                  className="p-1 border border-gray-200 rounded-lg text-gray-500 bg-white hover:shadow-sm disabled:opacity-40 disabled:hover:shadow-none disabled:hover:bg-transparent transition-all cursor-pointer"
                >
                  <ChevronLeft size={13} />
                </button>

                {/* Page indicators */}
                <div className="flex gap-1">
                  {Array.from({ length: Math.ceil(filteredBookings.length / itemsPerPage) }).map((_, index) => {
                    const pageNum = index + 1;
                    if (
                      pageNum === 1 ||
                      pageNum === Math.ceil(filteredBookings.length / itemsPerPage) ||
                      Math.abs(pageNum - bookingPage) <= 1
                    ) {
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setBookingPage(pageNum)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                            bookingPage === pageNum
                              ? "bg-[#061E8A] text-white border-[#061E8A]"
                              : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                    if (
                      (pageNum === 2 && bookingPage > 3) ||
                      (pageNum === Math.ceil(filteredBookings.length / itemsPerPage) - 1 && bookingPage < Math.ceil(filteredBookings.length / itemsPerPage) - 2)
                    ) {
                      return <span key={pageNum} className="text-slate-400 px-1 text-xs align-bottom">...</span>;
                    }
                    return null;
                  })}
                </div>

                {/* Next Button */}
                <button
                  onClick={() => setBookingPage((p) => Math.min(Math.ceil(filteredBookings.length / itemsPerPage), p + 1))}
                  disabled={bookingPage * itemsPerPage >= filteredBookings.length || loading}
                  className="p-1 border border-gray-200 rounded-lg text-gray-500 bg-white hover:shadow-sm disabled:opacity-40 disabled:hover:shadow-none disabled:hover:bg-transparent transition-all cursor-pointer"
                >
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "fleet" && (
        <div>
          {/* Status filtering */}
          <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-sm mb-6 flex flex-wrap gap-4 items-center justify-between">
            <div className="flex gap-2">
              <select
                value={vehicleFilterStatus}
                onChange={(e) => setVehicleFilterStatus(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none cursor-pointer"
              >
                <option value="">All Vehicles</option>
                <option value="Active">Active</option>
                <option value="Under Maintenance">Under Maintenance</option>
                <option value="Out of Service">Out of Service</option>
              </select>
              <button 
                onClick={fetchVehicles}
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs px-3 py-2 rounded-xl transition-all"
              >
                Apply Filter
              </button>
            </div>
            <div className="text-xs text-slate-400 font-bold">
              Total Fleet: {vehicles.length} Vehicles
            </div>
          </div>

          {/* Vehicles Fleet Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {vehicles.map((v) => {
              const isInactive = v.status === "Out of Service";
              return (
                <div 
                  key={v.id} 
                  className={`bg-white border rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between transition-all ${
                    isInactive 
                      ? "border-slate-300 opacity-60 bg-slate-50 filter grayscale" 
                      : "border-slate-100 hover:shadow-md"
                  }`}
                >
                  <div>
                    {/* Vehicle Image */}
                    {v.imageUrl ? (
                      <img src={v.imageUrl} className="w-full h-40 object-cover" />
                    ) : (
                      <div className="w-full h-40 bg-slate-100 flex flex-col items-center justify-center text-slate-400">
                        <Truck size={36} />
                        <span className="text-[10px] mt-1 font-bold">No photo uploaded</span>
                      </div>
                    )}

                    <div className="p-5">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-black text-slate-700 text-sm">{v.plateNumber}</h3>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{v.vehicleType}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          v.status === "Active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                          v.status === "Under Maintenance" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-red-50 text-red-700 border border-red-200"
                        }`}>
                          {v.status === "Out of Service" ? "Inactive" : v.status}
                        </span>
                      </div>

                      <div className="space-y-2 mt-4 text-xs font-semibold text-slate-500">
                        <div className="flex justify-between">
                          <span>Model/Make:</span>
                          <span className="text-slate-700">{v.model || "N/A"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Capacity:</span>
                          <span className="text-slate-700">{v.capacity ? `${v.capacity} Patients` : "N/A"}</span>
                        </div>
                        <div className="border-t border-slate-100 my-2 pt-2">
                          <div className="flex justify-between items-center py-0.5">
                            <span className="text-[10px] text-slate-400 uppercase tracking-wide">Fitness Expiry:</span>
                            {getExpiryBadge(v.fitnessCertExpiry)}
                          </div>
                          <div className="flex justify-between items-center py-0.5">
                            <span className="text-[10px] text-slate-400 uppercase tracking-wide">Insurance Expiry:</span>
                            {getExpiryBadge(v.insuranceExpiry)}
                          </div>
                          <div className="flex justify-between items-center py-0.5">
                            <span className="text-[10px] text-slate-400 uppercase tracking-wide">Last Serviced:</span>
                            <span className="text-slate-700">{v.lastServiceDate || "N/A"}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="p-5 bg-slate-50/75 border-t border-slate-100 flex gap-2 justify-end">
                    {v.status === "Active" ? (
                      <>
                        <button 
                          onClick={() => toggleVehicleStatus(v, "Under Maintenance")}
                          className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] px-2 py-1 rounded-lg transition-all cursor-pointer"
                        >
                          Put in Maintenance
                        </button>
                        <button 
                          onClick={() => toggleVehicleStatus(v, "Out of Service")}
                          className="bg-red-500 hover:bg-red-600 text-white font-bold text-[10px] px-2 py-1 rounded-lg transition-all cursor-pointer"
                        >
                          Set Inactive
                        </button>
                      </>
                    ) : v.status === "Under Maintenance" ? (
                      <>
                        <button 
                          onClick={() => toggleVehicleStatus(v, "Active")}
                          className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[10px] px-2 py-1 rounded-lg transition-all cursor-pointer"
                        >
                          Set Active
                        </button>
                        <button 
                          onClick={() => toggleVehicleStatus(v, "Out of Service")}
                          className="bg-red-500 hover:bg-red-600 text-white font-bold text-[10px] px-2 py-1 rounded-lg transition-all cursor-pointer"
                        >
                          Set Inactive
                        </button>
                      </>
                    ) : (
                      <button 
                        onClick={() => toggleVehicleStatus(v, "Active")}
                        className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[10px] px-2 py-1 rounded-lg transition-all cursor-pointer"
                      >
                        Set Active
                      </button>
                    )}
                    <button 
                      onClick={() => openEditVehicleModal(v)}
                      className="bg-[#061E8A] hover:bg-[#04155f] text-white font-bold text-[10px] px-2 py-1 rounded-lg transition-all cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === "drivers" && (
        <div>
          {/* Driver Filter */}
          <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-sm mb-6 flex justify-between items-center">
            <select
              value={driverFilterStatus}
              onChange={(e) => setDriverFilterStatus(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Suspended">Suspended</option>
            </select>
            <button 
              onClick={fetchDrivers}
              className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs px-3 py-2 rounded-xl transition-all"
            >
              Apply Filter
            </button>
          </div>

          {/* Drivers Table */}
          <div className="bg-white border border-gray-150 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto max-h-[550px] overflow-y-auto table-container">
              <table className="w-full text-left border-collapse table-auto">
                <thead>
                  <tr className="bg-[#061E8A] text-white">
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[10%] whitespace-nowrap">Driver Photo</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[15%] whitespace-nowrap">Full Name</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[15%] whitespace-nowrap">Contact Number</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[15%] whitespace-nowrap">License Details</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[15%] whitespace-nowrap">License Expiry</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[12%] whitespace-nowrap">License Document</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-left w-[10%] whitespace-nowrap">Status</th>
                    <th className="py-2 px-2.5 font-bold text-[11px] uppercase tracking-wider text-right w-[8%] whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
              <tbody className="divide-y divide-slate-100 text-[11px]">
                {drivers.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/50 transition-colors border-b border-slate-100">
                    <td className="py-1.5 px-2.5">
                      {d.profileImageUrl ? (
                        <img src={d.profileImageUrl} className="w-8 h-8 object-cover rounded-full border border-slate-200" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400"><UserRound size={14} /></div>
                      )}
                    </td>
                    <td className="py-1.5 px-2.5">
                      <button
                        type="button"
                        onClick={() => openDriverDetailModal(d)}
                        className="font-extrabold text-[#061E8A] hover:underline cursor-pointer text-left font-sans text-[11px]"
                      >
                        {d.fullName}
                      </button>
                    </td>
                    <td className="py-1.5 px-2.5 font-semibold text-slate-500">{d.contactNumber}</td>
                    <td className="py-1.5 px-2.5 font-semibold text-slate-600">{d.licenseNumber}</td>
                    <td className="py-1.5 px-2.5">{getExpiryBadge(d.licenseExpiry)}</td>
                    <td className="py-1.5 px-2.5">
                      {d.licenseDocUrl ? (
                        <a 
                          href={d.licenseDocUrl} 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-[#061E8A] hover:underline font-bold flex items-center gap-1"
                        >
                          <FileText size={13} /> View License
                        </a>
                      ) : (
                        <span className="text-slate-450 italic">No doc uploaded</span>
                      )}
                    </td>
                    <td className="py-1.5 px-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        d.status === "Active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                        d.status === "Inactive" ? "bg-slate-50 text-slate-500 border border-slate-200" : "bg-red-50 text-red-700 border border-red-200"
                      }`}>
                        {d.status}
                      </span>
                    </td>
                    <td className="py-1.5 px-2.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        {d.status === "Active" ? (
                          <button
                            onClick={() => toggleDriverStatus(d, "Suspended")}
                            className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] px-2 py-1 rounded-lg cursor-pointer"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            onClick={() => toggleDriverStatus(d, "Active")}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[10px] px-2 py-1 rounded-lg cursor-pointer"
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === "shifts" && (
        <div>
          {/* Week Calendar Navigation */}
          <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-sm mb-6 flex items-center justify-between">
            <div className="flex gap-2">
              <button 
                onClick={() => setWeekOffset(prev => prev - 1)}
                className="px-3 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all"
              >
                Previous Week
              </button>
              <button 
                onClick={() => setWeekOffset(0)}
                className="px-3 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all"
              >
                Current Week
              </button>
              <button 
                onClick={() => setWeekOffset(prev => prev + 1)}
                className="px-3 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all"
              >
                Next Week
              </button>
            </div>
            <div className="text-xs text-[#061E8A] font-black">
              Showing: {weekDays[0].dateString} to {weekDays[6].dateString}
            </div>
          </div>

          {/* Shift Weekly Grid */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-[#061E8A] text-white border-b border-blue-900/10">
                  <th className="py-2.5 px-4 font-bold text-xs uppercase tracking-wider text-left w-48">Driver Name</th>
                  {weekDays.map(day => (
                    <th key={day.name} className="py-2.5 px-4 text-center border-l border-blue-900/20 font-bold text-xs">
                      <span className="text-[10px] font-black text-blue-200 block uppercase">{day.name}</span>
                      <span className="text-xs font-bold text-white mt-0.5 block">{day.dateLabel}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {drivers.map(driver => (
                  <tr key={driver.id} className="hover:bg-slate-50/25 transition-colors">
                    <td className="p-4 align-top">
                      <div className="flex items-center gap-2">
                        {driver.profileImageUrl ? (
                          <img src={driver.profileImageUrl} className="w-7 h-7 object-cover rounded-full" />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center"><UserRound size={12} /></div>
                        )}
                        <div>
                          <span className="font-extrabold text-slate-700 block">{driver.fullName}</span>
                          <span className="text-[10px] text-slate-400 font-bold">{driver.status}</span>
                        </div>
                      </div>
                    </td>
                    {weekDays.map(day => {
                      // Filter shifts for this driver and day
                      const dayShifts = shifts.filter(
                        s => s.driverId === driver.id && s.shiftDate === day.dateString
                      );

                      return (
                        <td key={day.name} className="p-3 border-l border-slate-100 align-top h-24">
                          <div className="flex flex-col gap-1.5 h-full">
                            {dayShifts.map(shift => (
                              <div key={shift.id} className="bg-blue-50 border border-blue-200/50 rounded-lg p-1.5 flex flex-col justify-between select-none">
                                <div className="flex justify-between items-start gap-1">
                                  <span className="font-bold text-[9px] text-[#061E8A] tracking-tight">
                                    {shift.startTime.substring(0,5)} - {shift.endTime.substring(0,5)}
                                  </span>
                                  <button
                                    onClick={() => handleDeleteShift(driver.id, shift.id)}
                                    className="text-slate-400 hover:text-red-600 transition-colors p-0.5 cursor-pointer"
                                  >
                                    <Trash size={10} />
                                  </button>
                                </div>
                                <span className={`text-[8px] font-black uppercase mt-1 px-1 rounded inline-block self-start ${
                                  shift.status === "Scheduled" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                                }`}>
                                  {shift.status}
                                </span>
                              </div>
                            ))}

                            {/* Add quick shift link */}
                            {day.dateString >= todayDateStr ? (
                              <button
                                onClick={() => {
                                  setNewShiftData({
                                    driverId: String(driver.id),
                                    shiftDate: day.dateString,
                                    startTime: "08:00",
                                    endTime: "16:00"
                                  });
                                  setIsQuickShift(true);
                                  setIsNewShiftModalOpen(true);
                                }}
                                className="mt-auto w-full border border-dashed border-slate-200 hover:border-[#061E8A]/40 text-slate-400 hover:text-[#061E8A] py-1 rounded-lg flex items-center justify-center transition-all cursor-pointer"
                              >
                                <Plus size={10} />
                              </button>
                            ) : (
                              <button
                                disabled
                                className="mt-auto w-full border border-dashed border-slate-150 text-slate-300 py-1 rounded-lg flex items-center justify-center cursor-not-allowed opacity-50"
                              >
                                <Plus size={10} />
                              </button>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- MODALS --- */}

      {/* Assignment Modal */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40  p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md shadow-2xl p-6 relative">
            <button 
              onClick={() => setIsAssignModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <XCircle size={20} />
            </button>

            <h3 className="text-base font-black text-[#061E8A] flex items-center gap-1.5 mb-4">
              <Truck className="text-[#061E8A]" />
              Assign Fleet Resource
            </h3>

            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 text-xs text-slate-500 font-semibold mb-5">
              <div><span className="font-extrabold text-slate-700">Patient:</span> {currentBookingForAssign?.patientName}</div>
              <div><span className="font-extrabold text-slate-700">Pickup:</span> {currentBookingForAssign?.pickupLocation}</div>
              <div><span className="font-extrabold text-slate-700">Time:</span> {currentBookingForAssign?.scheduledTime ? new Date(currentBookingForAssign.scheduledTime).toLocaleString() : "Immediate"}</div>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-500 mb-1.5 font-extrabold">Available Vehicles (Active & Free)</label>
                {availableVehicles.length === 0 ? (
                  <div className="bg-red-50 text-red-700 border border-red-200/50 rounded-xl p-3 text-center">
                    No active vehicles are free during this time.
                  </div>
                ) : (
                  <select
                    value={selectedAssignVehicle}
                    onChange={(e) => setSelectedAssignVehicle(e.target.value)}
                    required
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
                  >
                    <option value="">-- Choose Vehicle --</option>
                    {availableVehicles.map(v => (
                      <option key={v.id} value={v.id}>{v.plateNumber} ({v.vehicleType} - {v.model})</option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-slate-500 mb-1.5 font-extrabold">Available Drivers (On Shift & Free)</label>
                {availableDrivers.length === 0 ? (
                  <div className="bg-red-50 text-red-700 border border-red-200/50 rounded-xl p-3 text-center">
                    No active drivers scheduled on shifts are free during this time.
                  </div>
                ) : (
                  <select
                    value={selectedAssignDriver}
                    onChange={(e) => setSelectedAssignDriver(e.target.value)}
                    required
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
                  >
                    <option value="">-- Choose Driver --</option>
                    {availableDrivers.map(d => (
                      <option key={d.id} value={d.id}>{d.fullName} ({d.contactNumber})</option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex gap-2 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={availableVehicles.length === 0 || availableDrivers.length === 0}
                  className="bg-[#061E8A] hover:bg-[#04155f] text-white px-4 py-2 rounded-xl disabled:opacity-50 cursor-pointer"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Booking Request Modal */}
      {isNewBookingModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40  p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setIsNewBookingModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <XCircle size={20} />
            </button>

            <h3 className="text-base font-black text-[#061E8A] flex items-center gap-1.5 mb-4">
              <Plus className="text-[#061E8A]" />
              New Ambulance Trip Request
            </h3>

            <form onSubmit={handleCreateBooking} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Patient Name *</label>
                  <input
                    type="text"
                    required
                    value={newBookingData.patientName}
                    onChange={(e) => setNewBookingData(prev => ({ ...prev, patientName: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none"
                    placeholder="Enter full name"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Patient ID (Optional)</label>
                  <input
                    type="text"
                    value={newBookingData.patientId}
                    onChange={(e) => setNewBookingData(prev => ({ ...prev, patientId: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none"
                    placeholder="HMS-PAT-1002"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Contact Number *</label>
                  <div className="flex gap-1.5">
                    <select
                      value={bookingCountryCode}
                      onChange={(e) => setBookingCountryCode(e.target.value)}
                      className="w-[95px] border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer bg-slate-50 font-black text-slate-700"
                    >
                      <option value="+94">+94 (SL)</option>
                      <option value="+91">+91 (IN)</option>
                      <option value="+1">+1 (US)</option>
                      <option value="+44">+44 (UK)</option>
                      <option value="+61">+61 (AU)</option>
                      <option value="+65">+65 (SG)</option>
                      <option value="+971">+971 (AE)</option>
                    </select>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={bookingPhoneDigits}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "");
                        if (val.length <= 10) {
                          setBookingPhoneDigits(val);
                        }
                      }}
                      className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none"
                      placeholder="e.g. 771234567"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Emergency Level</label>
                  <select
                    value={newBookingData.emergencyLevel}
                    onChange={(e) => setNewBookingData(prev => ({ ...prev, emergencyLevel: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Urgent">Urgent</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Pickup Location</label>
                  <input
                    type="text"
                    required
                    value={newBookingData.pickupLocation}
                    onChange={(e) => setNewBookingData(prev => ({ ...prev, pickupLocation: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none"
                    placeholder="e.g. Ward Unit 2 / Address"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Requested By</label>
                  <select
                    value={newBookingData.requestedBy}
                    onChange={(e) => setNewBookingData(prev => ({ ...prev, requestedBy: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Receptionist">Receptionist</option>
                    <option value="Emergency (A&E)">Emergency (A&E)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Scheduled Date/Time (Leave blank for Immediate)</label>
                  <input
                    type="datetime-local"
                    min={localDateTimeMin}
                    value={newBookingData.scheduledTime}
                    onChange={(e) => setNewBookingData(prev => ({ ...prev, scheduledTime: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Assign Ambulance (Optional)</label>
                  <select
                    value={newBookingData.vehicleId}
                    onChange={(e) => setNewBookingData(prev => ({ ...prev, vehicleId: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  >
                    <option value="">-- Select Available Ambulance --</option>
                    {newBookingAvailableVehicles.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.plateNumber} - {v.vehicleType}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Assign Driver (Optional)</label>
                  <select
                    value={newBookingData.driverId}
                    onChange={(e) => setNewBookingData(prev => ({ ...prev, driverId: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  >
                    <option value="">-- Select Shifted Driver --</option>
                    {newBookingAvailableDrivers.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.fullName} ({d.contactNumber})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setIsNewBookingModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#061E8A] hover:bg-[#04155f] text-white px-4 py-2 rounded-xl cursor-pointer"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Vehicle Modal */}
      {isNewVehicleModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40  p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setIsNewVehicleModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <XCircle size={20} />
            </button>

            <h3 className="text-base font-black text-[#061E8A] flex items-center gap-1.5 mb-4">
              <Plus className="text-[#061E8A]" />
              Add New Ambulance Vehicle
            </h3>

            <form onSubmit={handleCreateVehicle} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Plate Number (Required & Unique)</label>
                  <input
                    type="text"
                    required
                    value={newVehicleData.plateNumber}
                    onChange={(e) => setNewVehicleData(prev => ({ ...prev, plateNumber: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none"
                    placeholder="e.g. WP-CAD-4902"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Vehicle Type</label>
                  <select
                    value={newVehicleData.vehicleType}
                    onChange={(e) => setNewVehicleData(prev => ({ ...prev, vehicleType: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  >
                    <option value="Basic Life Support (BLS)">Basic Life Support (BLS)</option>
                    <option value="Advanced Life Support (ALS)">Advanced Life Support (ALS)</option>
                    <option value="Patient Transport">Patient Transport</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Model / Make</label>
                  <input
                    type="text"
                    value={newVehicleData.model}
                    onChange={(e) => setNewVehicleData(prev => ({ ...prev, model: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none"
                    placeholder="e.g. Toyota HiAce 2024"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Patient Capacity</label>
                  <input
                    type="number"
                    min="1"
                    value={newVehicleData.capacity}
                    onChange={(e) => setNewVehicleData(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Fitness Expiry</label>
                  <input
                    type="date"
                    value={newVehicleData.fitnessCertExpiry}
                    onChange={(e) => setNewVehicleData(prev => ({ ...prev, fitnessCertExpiry: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Insurance Expiry</label>
                  <input
                    type="date"
                    value={newVehicleData.insuranceExpiry}
                    onChange={(e) => setNewVehicleData(prev => ({ ...prev, insuranceExpiry: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Last Service Date</label>
                  <input
                    type="date"
                    value={newVehicleData.lastServiceDate}
                    onChange={(e) => setNewVehicleData(prev => ({ ...prev, lastServiceDate: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 mb-1.5 font-extrabold">Vehicle Photo</label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, "ambulance", "vehicle")}
                    className="hidden"
                    id="vehicle-image-upload"
                  />
                  <label 
                    htmlFor="vehicle-image-upload"
                    className="border border-dashed border-slate-350 hover:border-[#061E8A]/40 text-slate-500 hover:text-[#061E8A] px-4 py-3 rounded-xl cursor-pointer flex items-center gap-1.5 transition-all bg-slate-50/50"
                  >
                    <Upload size={14} /> {uploadingImage ? "Uploading..." : "Upload Photo"}
                  </label>
                  {newVehicleData.imageUrl && (
                    <span className="text-emerald-600 flex items-center gap-1">
                      <CheckCircle size={14} /> Image ready
                    </span>
                  )}
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setIsNewVehicleModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#061E8A] hover:bg-[#04155f] text-white px-4 py-2 rounded-xl cursor-pointer"
                >
                  Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Driver Modal */}
      {isNewDriverModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40  p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setIsNewDriverModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <XCircle size={20} />
            </button>

            <h3 className="text-base font-black text-[#061E8A] flex items-center gap-1.5 mb-4">
              <Plus className="text-[#061E8A]" />
              Register New Driver
            </h3>

            <form onSubmit={handleCreateDriver} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Full Name</label>
                  <input
                    type="text"
                    required
                    value={newDriverData.fullName}
                    onChange={(e) => setNewDriverData(prev => ({ ...prev, fullName: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none"
                    placeholder="Enter full name"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Contact Number</label>
                  <div className="flex gap-1.5">
                    <select
                      value={driverCountryCode}
                      onChange={(e) => setDriverCountryCode(e.target.value)}
                      className="w-[95px] border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer bg-slate-50 font-black text-slate-700"
                    >
                      <option value="+94">+94 (SL)</option>
                      <option value="+91">+91 (IN)</option>
                      <option value="+1">+1 (US)</option>
                      <option value="+44">+44 (UK)</option>
                      <option value="+61">+61 (AU)</option>
                      <option value="+65">+65 (SG)</option>
                      <option value="+971">+971 (AE)</option>
                    </select>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={driverPhoneDigits}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "");
                        if (val.length <= 10) {
                          setDriverPhoneDigits(val);
                        }
                      }}
                      className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none"
                      placeholder="e.g. 771234567"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">License Number (Unique & Required)</label>
                  <input
                    type="text"
                    required
                    value={newDriverData.licenseNumber}
                    onChange={(e) => setNewDriverData(prev => ({ ...prev, licenseNumber: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none"
                    placeholder="e.g. DL-2901-X9"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">License Expiry Date</label>
                  <input
                    type="date"
                    required
                    min={todayDateStr}
                    value={newDriverData.licenseExpiry}
                    onChange={(e) => setNewDriverData(prev => ({ ...prev, licenseExpiry: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Profile Photo</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, "profile", "driverProfile")}
                      className="hidden"
                      id="driver-profile-upload"
                    />
                    <label 
                      htmlFor="driver-profile-upload"
                      className="border border-dashed border-slate-350 hover:border-[#061E8A]/40 text-slate-500 hover:text-[#061E8A] px-4 py-3 rounded-xl cursor-pointer flex items-center gap-1.5 transition-all bg-slate-50/50"
                    >
                      <Upload size={14} /> {uploadingProfile ? "Uploading..." : "Upload Profile Photo"}
                    </label>
                    {newDriverData.profileImageUrl && (
                      <span className="text-emerald-600 flex items-center gap-1">
                        <CheckCircle size={14} /> Ready
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">License Doc/Image</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => handleFileUpload(e, "driverLicense", "driverDoc")}
                      className="hidden"
                      id="driver-doc-upload"
                    />
                    <label 
                      htmlFor="driver-doc-upload"
                      className="border border-dashed border-slate-350 hover:border-[#061E8A]/40 text-slate-500 hover:text-[#061E8A] px-4 py-3 rounded-xl cursor-pointer flex items-center gap-1.5 transition-all bg-slate-50/50"
                    >
                      <Upload size={14} /> {uploadingDoc ? "Uploading..." : "Upload License Doc"}
                    </label>
                    {newDriverData.licenseDocUrl && (
                      <span className="text-emerald-600 flex items-center gap-1">
                        <CheckCircle size={14} /> Ready
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setIsNewDriverModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#061E8A] hover:bg-[#04155f] text-white px-4 py-2 rounded-xl cursor-pointer"
                >
                  Save Driver
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Shift Modal */}
      {isNewShiftModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40  p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md shadow-2xl p-6 relative">
            <button 
              onClick={() => setIsNewShiftModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <XCircle size={20} />
            </button>

            <h3 className="text-base font-black text-[#061E8A] flex items-center gap-1.5 mb-4">
              <Calendar className="text-[#061E8A]" />
              Schedule Driver Duty Shift
            </h3>

            {isQuickShift && (
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3 mb-4 flex items-center justify-between text-xs text-[#061E8A]">
                <div>
                  <span className="text-slate-400 block font-bold uppercase text-[9px] tracking-wider">Driver</span>
                  <span className="font-black text-sm">{drivers.find(d => String(d.id) === newShiftData.driverId)?.fullName || "Driver"}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block font-bold uppercase text-[9px] tracking-wider">Date</span>
                  <span className="font-black text-sm">{newShiftData.shiftDate}</span>
                </div>
              </div>
            )}

            <form onSubmit={handleCreateShift} className="space-y-4 text-xs font-semibold">
              {!isQuickShift && (
                <>
                  <div>
                    <label className="block text-slate-500 mb-1.5 font-extrabold">Ambulance Driver</label>
                    <select
                      value={newShiftData.driverId}
                      onChange={(e) => setNewShiftData(prev => ({ ...prev, driverId: e.target.value }))}
                      required
                      className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                    >
                      <option value="">-- Choose Driver --</option>
                      {drivers.map(d => (
                        <option key={d.id} value={d.id}>{d.fullName} ({d.status})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-500 mb-1.5 font-extrabold">Shift Date</label>
                    <input
                      type="date"
                      required
                      min={todayDateStr}
                      value={newShiftData.shiftDate}
                      onChange={(e) => setNewShiftData(prev => ({ ...prev, shiftDate: e.target.value }))}
                      className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                    />
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">Start Time</label>
                  <input
                    type="time"
                    required
                    value={newShiftData.startTime}
                    onChange={(e) => setNewShiftData(prev => ({ ...prev, startTime: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5 font-extrabold">End Time</label>
                  <input
                    type="time"
                    required
                    value={newShiftData.endTime}
                    onChange={(e) => setNewShiftData(prev => ({ ...prev, endTime: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setIsNewShiftModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#061E8A] hover:bg-[#04155f] text-white px-4 py-2 rounded-xl cursor-pointer"
                >
                  Schedule Shift
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Vehicle Modal */}
      {isEditVehicleModalOpen && currentVehicleForEdit && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40  p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setIsEditVehicleModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <XCircle size={20} />
            </button>

            <h3 className="text-base font-black text-[#061E8A] flex items-center gap-1.5 mb-4">
              <Edit className="text-[#061E8A]" size={16} />
              Edit Vehicle Details
            </h3>

            <form onSubmit={handleEditVehicleSubmit} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5 font-bold">Plate Number (Read-only)</label>
                  <input
                    type="text"
                    disabled
                    value={editVehicleData.plateNumber}
                    className="w-full border border-slate-200 rounded-xl p-3 bg-slate-105 text-slate-400 cursor-not-allowed focus:outline-none font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5 font-bold">Vehicle Type (Read-only)</label>
                  <select
                    disabled
                    value={editVehicleData.vehicleType}
                    className="w-full border border-slate-200 rounded-xl p-3 bg-slate-105 text-slate-400 cursor-not-allowed focus:outline-none"
                  >
                    <option value="Basic Life Support (BLS)">Basic Life Support (BLS)</option>
                    <option value="Advanced Life Support (ALS)">Advanced Life Support (ALS)</option>
                    <option value="Patient Transport">Patient Transport</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5 font-bold">Model / Make (Read-only)</label>
                  <input
                    type="text"
                    disabled
                    value={editVehicleData.model}
                    className="w-full border border-slate-200 rounded-xl p-3 bg-slate-105 text-slate-400 cursor-not-allowed focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5 font-bold">Patient Capacity (Read-only)</label>
                  <input
                    type="number"
                    disabled
                    value={editVehicleData.capacity}
                    className="w-full border border-slate-200 rounded-xl p-3 bg-slate-105 text-slate-400 cursor-not-allowed focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border border-blue-200 rounded-xl p-2.5 bg-blue-50/10 shadow-sm col-span-1">
                  <label className="block text-[#061E8A] mb-1.5 font-black text-xs">Fitness Cert Expiry (EDITABLE)</label>
                  <input
                    type="date"
                    required
                    value={editVehicleData.fitnessCertExpiry}
                    onChange={(e) => setEditVehicleData(prev => ({ ...prev, fitnessCertExpiry: e.target.value }))}
                    className="w-full border border-blue-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer bg-white text-slate-800 font-bold"
                  />
                </div>
                <div className="border border-blue-200 rounded-xl p-2.5 bg-blue-50/10 shadow-sm col-span-1">
                  <label className="block text-[#061E8A] mb-1.5 font-black text-xs">Insurance Expiry (EDITABLE)</label>
                  <input
                    type="date"
                    required
                    value={editVehicleData.insuranceExpiry}
                    onChange={(e) => setEditVehicleData(prev => ({ ...prev, insuranceExpiry: e.target.value }))}
                    className="w-full border border-blue-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer bg-white text-slate-800 font-bold"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-slate-400 mb-1.5 font-bold">Last Service Date (Read-only)</label>
                  <input
                    type="date"
                    disabled
                    value={editVehicleData.lastServiceDate}
                    className="w-full border border-slate-200 rounded-xl p-3 bg-slate-105 text-slate-400 cursor-not-allowed focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditVehicleModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#061E8A] hover:bg-[#04155f] text-white px-4 py-2 rounded-xl cursor-pointer"
                >
                  Update Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Driver Detail Profile Modal */}
      {isDriverDetailModalOpen && currentDriverForDetail && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40  p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setIsDriverDetailModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-655"
            >
              <XCircle size={20} />
            </button>

            <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-5">
              {currentDriverForDetail.profileImageUrl ? (
                <img src={currentDriverForDetail.profileImageUrl} className="w-16 h-16 object-cover rounded-full border border-slate-200" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center border border-slate-200">
                  <UserRound size={32} />
                </div>
              )}
              <div>
                <h3 className="text-lg font-black text-[#061E8A]">{currentDriverForDetail.fullName}</h3>
                <span className={`inline-block mt-1 px-2.5 py-0.5 rounded text-[10px] font-black uppercase ${
                  currentDriverForDetail.status === "Active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                  currentDriverForDetail.status === "Inactive" ? "bg-slate-50 text-slate-500 border border-slate-200" : "bg-red-50 text-red-700 border border-red-200"
                }`}>
                  Status: {currentDriverForDetail.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-semibold text-slate-600">
              {/* Left Column: Details */}
              <div className="space-y-4">
                <h4 className="font-black text-xs text-[#061E8A] uppercase tracking-wider border-b border-slate-100 pb-1 flex items-center gap-1">
                  <UserRound size={12} className="text-[#061E8A]" /> Registry Information
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Contact Number:</span>
                    <span className="text-slate-800 font-bold">{currentDriverForDetail.contactNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">License Number:</span>
                    <span className="text-slate-800 font-bold">{currentDriverForDetail.licenseNumber}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">License Expiry:</span>
                    {getExpiryBadge(currentDriverForDetail.licenseExpiry)}
                  </div>
                  <div className="pt-2">
                    {currentDriverForDetail.licenseDocUrl ? (
                      <a 
                        href={currentDriverForDetail.licenseDocUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#061E8A] font-bold p-3 rounded-xl flex items-center justify-center gap-1.5 transition-all text-center"
                      >
                        <FileText size={14} /> View License Document
                      </a>
                    ) : (
                      <div className="text-slate-400 italic text-center p-3 bg-slate-50 border border-dashed rounded-xl">
                        No license document uploaded
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Shifts and Trips */}
              <div className="space-y-4">
                <h4 className="font-black text-xs text-[#061E8A] uppercase tracking-wider border-b border-slate-100 pb-1 flex items-center gap-1">
                  <Calendar size={12} className="text-[#061E8A]" /> Weekly Shift Schedule
                </h4>
                {driverDetailShifts.length === 0 ? (
                  <div className="text-slate-400 italic p-3 bg-slate-50 border border-dashed rounded-xl text-center">
                    No shifts scheduled for this week.
                  </div>
                ) : (
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {driverDetailShifts.map((s, i) => (
                      <div key={i} className="flex justify-between items-center p-2 bg-slate-50 border border-slate-100 rounded-lg">
                        <span className="font-bold text-slate-700">{s.shiftDate}</span>
                        <span className="text-[#061E8A] font-bold font-mono">{s.startTime.substring(0,5)} - {s.endTime.substring(0,5)}</span>
                      </div>
                    ))}
                  </div>
                )}

                <h4 className="font-black text-xs text-[#061E8A] uppercase tracking-wider border-b border-slate-100 pb-1 pt-2 flex items-center gap-1">
                  <Activity size={12} className="text-[#061E8A]" /> Assigned Trips
                </h4>
                {driverDetailBookings.length === 0 ? (
                  <div className="text-slate-400 italic p-3 bg-slate-50 border border-dashed rounded-xl text-center">
                    No bookings assigned to this driver.
                  </div>
                ) : (
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {driverDetailBookings.map((b, i) => (
                      <div key={i} className="p-2 bg-slate-50 border border-slate-100 rounded-lg flex flex-col gap-0.5">
                        <div className="flex justify-between font-bold">
                          <span className="text-slate-700">{b.patientName}</span>
                          <span className="text-[#061E8A]">{b.status}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {b.pickupLocation} ➔ {b.destination}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-5 border-t border-slate-100 mt-5">
              <button
                type="button"
                onClick={() => setIsDriverDetailModalOpen(false)}
                className="bg-[#061E8A] hover:bg-[#04155f] text-white font-bold px-5 py-2 rounded-xl transition-all cursor-pointer"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminConfirmModal
        open={!!cancelBookingTarget}
        title="Cancel Ambulance Booking"
        message="Are you sure you want to cancel this booking request? This action will set its status to Cancelled."
        confirmText="Confirm Cancellation"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Cancellation --"
        reasons={[
          { value: "Patient Request", label: "Patient Request" },
          { value: "Ambulance Breakdown", label: "Ambulance Breakdown / Service Issue" },
          { value: "No Driver Available", label: "No Driver Available" },
          { value: "Destination Changed", label: "Destination Changed" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={executeCancelBooking}
        onCancel={() => setCancelBookingTarget(null)}
      />

      <AdminConfirmModal
        open={!!deleteBookingTarget}
        title="Delete Booking Request"
        message="Are you sure you want to permanently delete this booking request? This action cannot be undone."
        confirmText="Confirm Delete"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Deletion --"
        reasons={[
          { value: "Duplicate Request", label: "Duplicate Request" },
          { value: "Incorrect Entry", label: "Incorrect Entry" },
          { value: "Cancelled Request", label: "Cancelled Request cleanup" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={executeDeleteBooking}
        onCancel={() => setDeleteBookingTarget(null)}
      />

      <AdminConfirmModal
        open={!!deleteShiftTarget}
        title="Cancel Shift Assignment"
        message="Are you sure you want to cancel this shift assignment? This action will remove the shift record."
        confirmText="Confirm Cancel Shift"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Cancellation --"
        reasons={[
          { value: "Driver Leave", label: "Driver Leave / Time Off" },
          { value: "Shift Rescheduled", label: "Shift Rescheduled" },
          { value: "Incorrect Allocation", label: "Incorrect Shift Allocation" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={executeDeleteShift}
        onCancel={() => setDeleteShiftTarget(null)}
      />
    </div>
  );
}
