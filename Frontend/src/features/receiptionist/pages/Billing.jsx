import React, { useState, useEffect } from "react";
import {
  CreditCard, Plus, CheckCircle, Clock, AlertCircle, ArrowRight,
  TrendingUp, Download, ListFilter, Building, ShieldCheck, ArrowUpRight, BarChart3, X, HelpCircle, Search,
  MoreVertical, Edit, Trash2
} from "lucide-react";
import Swal from "sweetalert2";
import { getAuthHeaders } from "../services/receptionistService";

import ConsultationBilling from "./ConsultationBilling";
import LabExtraServicesBilling from "./LabExtraServicesBilling";
import InpatientBilling from "./InpatientBilling";

export default function Billing() {
  const [summary, setSummary] = useState({
    totalCollected: 0.0,
    pendingInvoiceAmount: 0.0,
    insuranceApproval: 0.0,
    todaysTransactions: 0,
    claimsSubmitted: 0,
    rejectionQueries: 0,
    averagePayout: 0.0,
    reconciliationMatch: 100.0,
    hospitalTrustAmount: 0.0,
    aetnaAmount: 0.0,
    totalCollectedChange: "+0%",
    pendingInvoiceLabel: "Current Month",
    insuranceApprovalLabel: "Target",
    todaysTransactionsLabel: "Real-time",
    hospitalTrustScheduleTime: "",
    hospitalTrustScheduleDay: "today",
    aetnaStatusText: "No pending claims"
  });

  const [activeTab, setActiveTab] = useState(() => {
    return sessionStorage.getItem("billingActiveTab") || "Consultation";
  });
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSummary = async () => {
    try {
      const res = await fetch("/api/receptionist/billing/summary", {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setSummary(data);
      }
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
    <div className="bg-[#F8FAFC] min-h-screen p-8 font-['Inter',sans-serif]">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] font-['Inter',sans-serif] mb-2">Billing & Payments</h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px] font-['Inter',sans-serif]">Overview of daily financial operations and clinical receivables.</p>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-white border border-[#C5C5D4] rounded-[8px] p-1 shadow-sm shrink-0 items-center">
          {["Consultation", "Lab & Extra Services", "Inpatient"].map((tab, index, arr) => (
            <React.Fragment key={tab}>
              <button
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2.5 text-[14px] font-semibold rounded-[6px] transition-all cursor-pointer ${
                  activeTab === tab
                    ? "bg-[#001261] text-white shadow-sm"
                    : "text-[#454652] hover:bg-gray-50 hover:text-[#001261]"
                }`}
              >
                {tab}
              </button>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Card 1: Total Collected */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] pt-6 px-6 pb-10 shadow-sm flex flex-col justify-between h-[166px] transition-all duration-300 hover:shadow-md">
          <div className="flex justify-between items-center">
            <div className="w-9 h-9 rounded-[8px] bg-[#EFF6FF] flex items-center justify-center">
              <img src="/total_collected_icon.png" alt="Total Collected" className="w-[22px] h-[16px]" />
            </div>
            <span className={`text-[12px] font-bold leading-4 font-['Inter',sans-serif] ${
                summary.totalCollectedChange.startsWith('-') ? 'text-[#DC2626]' : 
                summary.totalCollectedChange === '0%' ? 'text-[#454652]' : 'text-[#16A34A]'
              }`}>
              {summary.totalCollectedChange.startsWith('-') ? '↓' : summary.totalCollectedChange === '0%' ? '' : '↑'}{summary.totalCollectedChange}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[12px] font-medium tracking-[0.6px] uppercase leading-4 font-['Inter',sans-serif]">TOTAL COLLECTED</span>
            <span className="text-[24px] font-semibold text-[#0B1C30] leading-8 tracking-[-0.24px] font-['Inter',sans-serif]">
              Rs. {summary.totalCollected.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Card 2: Pending Invoices */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] pt-6 px-6 pb-10 shadow-sm flex flex-col justify-between h-[166px] transition-all duration-300 hover:shadow-md">
          <div className="flex justify-between items-center">
            <div className="w-9 h-9 rounded-[8px] bg-[#FFF2F2] flex items-center justify-center">
              <img src="/pending_invoice_icon.png" alt="Pending Invoice" className="w-[19px] h-[21px]" />
            </div>
            <span className="text-[#454652] text-[12px] font-medium leading-4 font-['Inter',sans-serif]">
              Current Month
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[12px] font-medium tracking-[0.6px] uppercase leading-4 font-['Inter',sans-serif]">PENDING INVOICE AMOUNT</span>
            <span className="text-[24px] font-semibold text-[#0B1C30] leading-8 tracking-[-0.24px] font-['Inter',sans-serif]">
              Rs. {summary.pendingInvoiceAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Card 3: Insurance Approval */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] pt-6 px-6 pb-10 shadow-sm flex flex-col justify-between h-[166px] transition-all duration-300 hover:shadow-md">
          <div className="flex justify-between items-center">
            <div className="w-[32px] h-[36px] rounded-[8px] bg-[#001261]/10 flex items-center justify-center text-[#001261]">
              <ShieldCheck size={18} />
            </div>
            <span className={`text-[12px] font-bold leading-4 font-['Inter',sans-serif] flex items-center gap-1 ${
                summary.insuranceApproval >= 75 ? 'text-[#16A34A]' :
                summary.insuranceApproval >= 50 ? 'text-[#D97706]' :
                summary.insuranceApproval > 0 ? 'text-[#DC2626]' : 'text-[#454652]'
              }`}>
              {summary.insuranceApproval >= 75 ? <><CheckCircle size={13.33} /><span>Stable</span></> :
               summary.insuranceApproval >= 50 ? <><AlertCircle size={13.33} /><span>Moderate</span></> :
               summary.insuranceApproval > 0 ? <><AlertCircle size={13.33} /><span>Low</span></> :
               <span>N/A</span>}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[12px] font-medium tracking-[0.6px] uppercase leading-4 font-['Inter',sans-serif]">INSURANCE APPROVAL %</span>
            <span className="text-[24px] font-semibold text-[#0B1C30] leading-8 tracking-[-0.24px] font-['Inter',sans-serif]">
              {summary.insuranceApproval}%
            </span>
          </div>
        </div>

        {/* Card 4: Today's Transactions */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] pt-6 px-6 pb-10 shadow-sm flex flex-col justify-between h-[166px] transition-all duration-300 hover:shadow-md">
          <div className="flex justify-between items-center">
            <div className="w-[34px] h-[36px] rounded-[8px] bg-[#2170E4]/20 flex items-center justify-center">
              <img src="/todays_transactions_icon.png" alt="Today's Transactions" className="w-[18px] h-[20px]" />
            </div>
            <span className="text-[#454652] text-[12px] font-medium leading-4 font-['Inter',sans-serif]">
              Real-time
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[12px] font-medium tracking-[0.6px] uppercase leading-4 font-['Inter',sans-serif]">TODAY'S TRANSACTIONS</span>
            <span className="text-[24px] font-semibold text-[#0B1C30] leading-8 tracking-[-0.24px] font-['Inter',sans-serif]">
              {summary.todaysTransactions}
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
