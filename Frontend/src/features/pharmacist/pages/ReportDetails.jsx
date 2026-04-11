import React from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Users,
  Wallet,
  Download,
} from "lucide-react";
import PharmacistButton from "../components/PharmacistButton.jsx";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Area,
} from "recharts";

export default function ReportDetails() {
  const lastUpdated = "14 January 2025";

  const data = [
    { name: "1 Dec", value: 45 },
    { name: "8 Dec", value: 165 },
    { name: "16 Dec", value: 55 },
    { name: "31 Dec", value: 150 },
  ];

  const transactions = [
    { id: "2485855848598", date: "01 Dec 2021 10:25" },
    { id: "2485855848577", date: "02 Dec 2021 18:25" },
    { id: "2485855848563", date: "03 Dec 2021 18:25" },
    { id: "2485855848599", date: "05 Dec 2021 18:25" },
    { id: "2485855848568", date: "09 Dec 2021 18:25" },
    { id: "2485855848567", date: "10 Dec 2021 18:25" },
    { id: "2485855848564", date: "15 Dec 2021 18:25" },
    { id: "2485855848544", date: "21 Dec 2021 18:25" },
  ];

  return (
    <div className="p-8 bg-[#F8FAFC] min-h-screen">

      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Report Details
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Last Updated on {lastUpdated}
          </p>
        </div>

        <PharmacistButton variant="primary" className="shadow-md">
          <Download size={18} />
          Download Report
        </PharmacistButton>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-6 mt-8 max-w-3xl">
        <div className="bg-white rounded-2xl shadow-md p-6 flex justify-between">
          <div>
            <p className="text-sm text-slate-500 font-medium">Total Revenue</p>
            <h2 className="text-2xl font-bold mt-4">Rs. 40,367.00</h2>
            <p className="text-xs text-slate-400 mt-1">Last Day</p>
          </div>
          <Wallet className="text-[#53B4E4]" size={28} />
        </div>

        <div className="bg-white rounded-2xl shadow-md p-6 flex justify-between">
          <div>
            <p className="text-sm text-slate-500 font-medium">Total Customers</p>
            <h2 className="text-2xl font-bold mt-4">294</h2>
            <p className="text-xs text-slate-400 mt-1">Last Day</p>
          </div>
          <Users className="text-[#53B4E4]" size={28} />
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-4 gap-8 mt-10">
        <div>
          <label className="text-sm font-medium text-slate-700">Date Range</label>
          <select className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300">
            <option>Last Week</option>
            <option>Last Month</option>
            <option>Last Year</option>
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Medicine Name</label>
          <select className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300">            <option>- Select Medicine -</option>
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Patient ID</label>
          <select className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300">            <option>- Select Patient ID -</option>
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Doctor ID</label>
          <select className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300">            <option>- Select Doctor ID -</option>
          </select>
        </div>
      </div>

      {/* Chart + Table */}
      <div className="grid grid-cols-2 gap-8 mt-12">

        {/* Sales Chart */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h3 className="font-semibold text-slate-800 mb-6">Sales Made</h3>

          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#53B4E4"
                fill="#E0F2FE"
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#53B4E4"
                strokeWidth={3}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Transactions Table */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <div className="grid grid-cols-3 font-semibold text-slate-700 pb-4 border-b">
            <div>Transaction ID</div>
            <div>Date & Time</div>
            <div className="text-right">Action</div>
          </div>

          <div className="mt-4 space-y-4 max-h-[260px] overflow-y-auto">
            {transactions.map((t) => (
              <div
                key={t.id}
                className="grid grid-cols-3 text-sm text-slate-700"
              >
                <div>{t.id}</div>
                <div>{t.date}</div>
                <Link
                to={`/report-details/${t.id}`}
                className="text-[#53B4E4] font-semibold hover:opacity-80"
                >
                View Detail »
                </Link>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}