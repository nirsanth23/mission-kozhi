import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  CreditCard, Plus, CheckCircle, Clock, AlertCircle, ArrowRight,
  TrendingUp, Download, ListFilter, Building, ShieldCheck, ArrowUpRight, BarChart3, X, HelpCircle, Search,
  MoreVertical, Edit, Trash2
} from "lucide-react";
import Swal from "../../../utils/customSwal.js";
import { getAuthHeaders } from "../services/receptionistService";

import ConsultationBilling from "./ConsultationBilling";
import LabExtraServicesBilling from "./LabExtraServicesBilling";
import InpatientBilling from "./InpatientBilling";

export default function Billing() {
  const location = useLocation();
  const [metrics, setMetrics] = useState({
    totalCollected: 0.0,
    outpatientCollections: 0.0,
    inpatientCollections: 0.0,
    pendingInvoiceAmount: 0.0,
    todaysTransactions: 0
  });

  const [activeTab, setActiveTab] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "lab" || params.get("tab") === "lab-extra") {
      return "Lab & Extra Services";
    }
    if (params.get("tab") === "inpatient" || params.get("tab") === "inpatients") {
      return "Inpatient";
    }
    return sessionStorage.getItem("billingActiveTab") || "Consultation";
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("tab") === "lab" || params.get("tab") === "lab-extra") {
      setActiveTab("Lab & Extra Services");
      sessionStorage.setItem("billingActiveTab", "Lab & Extra Services");
    } else if (params.get("tab") === "inpatient" || params.get("tab") === "inpatients") {
      setActiveTab("Inpatient");
      sessionStorage.setItem("billingActiveTab", "Inpatient");
    }
  }, [location.search]);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const getAmount = (item) => {
    if (!item) return 0;
    if (item.totalAmount !== undefined && item.totalAmount !== null && Number(item.totalAmount) > 0) {
      return Number(item.totalAmount);
    }
    if (item.amount !== undefined && item.amount !== null && Number(item.amount) > 0) {
      return Number(item.amount);
    }
    let roomSum = 0;
    try {
      if (item.roomChargesJson) {
        const parsed = JSON.parse(item.roomChargesJson);
        parsed.forEach(r => { roomSum += Number(r.total || 0); });
      }
    } catch (e) {}
    let nurseSum = 0;
    try {
      if (item.nursingChargesJson) {
        const parsed = JSON.parse(item.nursingChargesJson);
        parsed.forEach(n => { nurseSum += Number(n.totalAmount || 0); });
      }
    } catch (e) {}
    return roomSum + nurseSum;
  };

  const isToday = (item) => {
    if (!item) return false;
    const now = new Date();
    const todayYear = now.getFullYear();
    const todayMonth = now.getMonth(); // 0-indexed
    const todayDate = now.getDate();
    const todayYMD = `${todayYear}-${String(todayMonth + 1).padStart(2, "0")}-${String(todayDate).padStart(2, "0")}`; // e.g. "2026-08-23"
    
    const day = String(todayDate).padStart(2, "0");
    const singleDay = String(todayDate);
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthName = monthNames[todayMonth];

    const checkDateVal = (val) => {
      if (!val) return false;
      const str = String(val).trim();
      if (!str) return false;
      if (str.startsWith(todayYMD)) return true;
      if ((str.includes(`${day} ${monthName}`) || str.includes(`${singleDay} ${monthName}`)) && str.includes(String(todayYear))) {
        return true;
      }
      try {
        const d = new Date(str);
        if (!isNaN(d.getTime())) {
          return d.getFullYear() === todayYear && d.getMonth() === todayMonth && d.getDate() === todayDate;
        }
      } catch (e) {}
      return false;
    };

    // If paidDate is explicitly present, prioritize it!
    if (item.paidDate) {
      return checkDateVal(item.paidDate);
    }
    
    if (checkDateVal(item.updatedAt)) return true;
    if (checkDateVal(item.createdAt)) return true;
    if (checkDateVal(item.date)) return true;
    if (checkDateVal(item.dischargeDate)) return true;
    if (checkDateVal(item.admitDate)) return true;

    return false;
  };

  const isTodayPaid = (item) => {
    if (!item) return false;
    const status = (item.status || "").trim().toLowerCase();
    if (status !== "paid" && status !== "completed") {
      return false; // MUST be Paid!
    }
    return isToday(item);
  };

  const fetchSummary = async () => {
    try {
      const [consRes, labRes, nurseRes, inpatRes] = await Promise.all([
        fetch("/api/receptionist/consultation-billing", { headers: getAuthHeaders() }),
        fetch("/api/receptionist/lab-test-payments", { headers: getAuthHeaders() }),
        fetch("/api/receptionist/nurse-service-payments", { headers: getAuthHeaders() }),
        fetch("/api/receptionist/inpatient-billing", { headers: getAuthHeaders() })
      ]);

      const consData = consRes.ok ? await consRes.json() : [];
      const labData = labRes.ok ? await labRes.json() : [];
      const nurseData = nurseRes.ok ? await nurseRes.json() : [];
      const inpatData = inpatRes.ok ? await inpatRes.json() : [];

      const consList = Array.isArray(consData) ? consData : [];
      const labList = Array.isArray(labData) ? labData : [];
      const nurseList = Array.isArray(nurseData) ? nurseData : [];
      const inpatList = Array.isArray(inpatData) ? inpatData : [];

      // 1. Consultation Today Paid
      const consTodayPaidItems = consList.filter(isTodayPaid);
      const consTodayPaid = consTodayPaidItems.reduce((sum, item) => sum + getAmount(item), 0);

      // 2. Lab Tests Today Paid
      const labTodayPaidItems = labList.filter(isTodayPaid);
      const labTodayPaid = labTodayPaidItems.reduce((sum, item) => sum + getAmount(item), 0);

      // 3. Nurse Services Today Paid
      const nurseTodayPaidItems = nurseList.filter(isTodayPaid);
      const nurseTodayPaid = nurseTodayPaidItems.reduce((sum, item) => sum + getAmount(item), 0);

      // 4. Inpatient Today Paid
      const inpatTodayPaidItems = inpatList.filter(isTodayPaid);
      const inpatTodayPaid = inpatTodayPaidItems.reduce((sum, item) => sum + getAmount(item), 0);

      // Total Collected (Today Paid sum across all 4 categories)
      const totalCollected = consTodayPaid + labTodayPaid + nurseTodayPaid + inpatTodayPaid;

      // Outpatient Collections (Today Paid sum for Consultation + Lab Tests + Nurse Services)
      const outpatientCollections = consTodayPaid + labTodayPaid + nurseTodayPaid;

      // Inpatient Collections (Today Paid sum for Inpatient only)
      const inpatientCollections = inpatTodayPaid;

      // Pending Invoice Amount (Pending sum across all 4)
      const consPendingSum = consList
        .filter(item => (item.status || "").toLowerCase() === "pending")
        .reduce((sum, item) => sum + getAmount(item), 0);

      const labPendingSum = labList
        .filter(item => (item.status || "").toLowerCase() === "pending")
        .reduce((sum, item) => sum + getAmount(item), 0);

      const nursePendingSum = nurseList
        .filter(item => (item.status || "").toLowerCase() === "pending")
        .reduce((sum, item) => sum + getAmount(item), 0);

      const inpatPendingSum = inpatList
        .filter(item => (item.status || "").toLowerCase() === "pending")
        .reduce((sum, item) => sum + getAmount(item), 0);

      const pendingInvoiceAmount = consPendingSum + labPendingSum + nursePendingSum + inpatPendingSum;

      // Today's Transactions Count: ONLY counts items marked as PAID TODAY across all 4 categories:
      // (1) Consultation + (2) Lab Tests + (3) Nurse Services + (4) Inpatient Billing
      const todaysTransactions = consTodayPaidItems.length + labTodayPaidItems.length + nurseTodayPaidItems.length + inpatTodayPaidItems.length;

      setMetrics({
        totalCollected,
        outpatientCollections,
        inpatientCollections,
        pendingInvoiceAmount,
        todaysTransactions
      });
    } catch (err) {
      console.error("Error fetching billing summary:", err);
    }
  };

  const fetchTransactions = async () => {
    setIsLoading(true);
    let endpoint = "/api/receptionist/billing/transactions";
    if (activeTab === "Consultation") {
      endpoint = "/api/receptionist/consultation-billing";
    } else if (activeTab === "Lab & Extra Services") {
      endpoint = "/api/receptionist/lab-billing";
    } else if (activeTab === "Inpatient") {
      endpoint = "/api/receptionist/inpatient-billing";
    }

    try {
      const res = await fetch(endpoint, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        const sortedData = (Array.isArray(data) ? data : []).sort((a, b) => {
          const numA = a?.invoiceId ? (parseInt(String(a.invoiceId).replace(/\D/g, ""), 10) || 0) : 0;
          const numB = b?.invoiceId ? (parseInt(String(b.invoiceId).replace(/\D/g, ""), 10) || 0) : 0;
          return numB - numA;
        });
        setTransactions(sortedData);
      } else {
        setTransactions([]);
      }
    } catch (err) {
      console.error("Error fetching transactions:", err);
      setTransactions([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    const interval = setInterval(() => {
      fetchSummary();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    sessionStorage.setItem("billingActiveTab", activeTab);
    fetchTransactions();
  }, [activeTab]);

  const handleDataUpdate = () => {
    fetchSummary();
    fetchTransactions();
  };


  return (
    <div className="bg-[#F8FAFC] min-h-screen p-8 font-['Poppins',sans-serif]">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] font-['Poppins',sans-serif] mb-2">Billing & Payments</h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px] font-['Poppins',sans-serif]">Overview of daily financial operations and clinical receivables.</p>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-white border border-[#C5C5D4] rounded-[8px] p-1 shadow-sm shrink-0 items-center">
          {["Consultation", "Lab & Extra Services", "Inpatient"].map((tab) => (
            <React.Fragment key={tab}>
              <button
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2.5 text-[14px] font-semibold rounded-[6px] transition-all cursor-pointer ${
                  activeTab === tab
                    ? "bg-[#061E8A] text-white shadow-sm"
                    : "text-[#454652] hover:bg-gray-50 hover:text-[#061E8A]"
                }`}
              >
                {tab}
              </button>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Metrics Cards Grid - 5 Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-5 mb-8">
        {/* Card 1: TOTAL COLLECTED */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] p-5 shadow-sm flex flex-col justify-between h-[155px] transition-all duration-300 hover:shadow-md">
          <div className="flex items-center">
            <div className="w-9 h-9 rounded-[8px] bg-[#EFF6FF] flex items-center justify-center text-[#061E8A]">
              <CreditCard size={19} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[11px] font-bold tracking-[0.5px] uppercase font-['Poppins',sans-serif]">
              TOTAL COLLECTED
            </span>
            <span className="text-[20px] xl:text-[22px] font-bold text-[#0B1C30] font-['Poppins',sans-serif] truncate">
              Rs. {metrics.totalCollected.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Card 2: OUTPATIENT COLLECTIONS */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] p-5 shadow-sm flex flex-col justify-between h-[155px] transition-all duration-300 hover:shadow-md">
          <div className="flex items-center">
            <div className="w-9 h-9 rounded-[8px] bg-[#ECFDF5] flex items-center justify-center text-[#059669]">
              <TrendingUp size={19} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[11px] font-bold tracking-[0.5px] uppercase font-['Poppins',sans-serif]">
              OUTPATIENT COLLECTIONS
            </span>
            <span className="text-[20px] xl:text-[22px] font-bold text-[#0B1C30] font-['Poppins',sans-serif] truncate">
              Rs. {metrics.outpatientCollections.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Card 3: INPATIENT COLLECTIONS */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] p-5 shadow-sm flex flex-col justify-between h-[155px] transition-all duration-300 hover:shadow-md">
          <div className="flex items-center">
            <div className="w-9 h-9 rounded-[8px] bg-[#F5F3FF] flex items-center justify-center text-[#7C3AED]">
              <Building size={19} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[11px] font-bold tracking-[0.5px] uppercase font-['Poppins',sans-serif]">
              INPATIENT COLLECTIONS
            </span>
            <span className="text-[20px] xl:text-[22px] font-bold text-[#0B1C30] font-['Poppins',sans-serif] truncate">
              Rs. {metrics.inpatientCollections.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Card 4: PENDING INVOICE AMOUNT */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] p-5 shadow-sm flex flex-col justify-between h-[155px] transition-all duration-300 hover:shadow-md">
          <div className="flex items-center">
            <div className="w-9 h-9 rounded-[8px] bg-[#FFF2F2] flex items-center justify-center text-[#DC2626]">
              <Clock size={19} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[11px] font-bold tracking-[0.5px] uppercase font-['Poppins',sans-serif]">
              PENDING INVOICE AMOUNT
            </span>
            <span className="text-[20px] xl:text-[22px] font-bold text-[#0B1C30] font-['Poppins',sans-serif] truncate">
              Rs. {metrics.pendingInvoiceAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Card 5: TODAY'S TRANSACTIONS */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] p-5 shadow-sm flex flex-col justify-between h-[155px] transition-all duration-300 hover:shadow-md">
          <div className="flex items-center">
            <div className="w-9 h-9 rounded-[8px] bg-[#2170E4]/10 flex items-center justify-center text-[#061E8A]">
              <BarChart3 size={19} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[11px] font-bold tracking-[0.5px] uppercase font-['Poppins',sans-serif]">
              TODAY'S TRANSACTIONS
            </span>
            <span className="text-[22px] font-bold text-[#0B1C30] font-['Poppins',sans-serif] truncate">
              {metrics.todaysTransactions}
            </span>
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Render appropriate child component based on active tab */}
        {activeTab === "Consultation" && (
          <ConsultationBilling 
            transactions={transactions} 
            onUpdate={handleDataUpdate} 
            isLoading={isLoading} 
          />
        )}
        
        {activeTab === "Lab & Extra Services" && (
          <LabExtraServicesBilling 
            transactions={transactions} 
            onUpdate={handleDataUpdate} 
            isLoading={isLoading}
          />
        )}
        
        {activeTab === "Inpatient" && (
          <InpatientBilling 
            transactions={transactions} 
            onUpdate={handleDataUpdate} 
            isLoading={isLoading}
          />
        )}
      </div>
    </div>
  );
}
