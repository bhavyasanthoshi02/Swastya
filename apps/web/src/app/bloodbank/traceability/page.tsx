"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Boxes,
  Droplets,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RefreshCw,
  ArrowLeft,
  Calendar,
  ShieldCheck,
  ShieldAlert,
  Plus,
  Truck,
  FlaskConical,
  XCircle,
  Package,
  Layers,
  ArrowUpDown,
  Barcode,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import {
  api,
  InventoryUnitItem,
} from "@/lib/api";
import { getStoredBloodBank, AuthBloodBank } from "@/lib/auth";
import { StockIntakeModal } from "@/components/bloodbank/StockIntakeModal";
import { formatDate } from "@/lib/mappers";

function formatBloodGroup(bg?: string | null): string {
  if (!bg) return "—";
  return bg
    .replace("_POSITIVE", "+")
    .replace("_NEGATIVE", "-")
    .replace("POSITIVE", "+")
    .replace("NEGATIVE", "-");
}

function formatComponentLabel(component?: string | null): string {
  if (!component) return "Whole Blood";
  if (component === "WHOLE_BLOOD") return "Whole Blood";
  if (component === "RBC") return "Packed Red Cells (RBC)";
  if (component === "PLATELETS") return "Platelets";
  if (component === "PLASMA") return "Plasma (FFP)";
  return component
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

export default function BloodUnitTraceabilityPage() {
  const [bloodbank, setBloodBank] = useState<AuthBloodBank | null>(null);
  const [units, setUnits] = useState<InventoryUnitItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [groupFilter, setGroupFilter] = useState<string>("ALL");
  const [componentFilter, setComponentFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isIntakeModalOpen, setIsIntakeModalOpen] = useState(false);

  const loadData = useCallback(async (background = false) => {
    try {
      if (background) setIsRefreshing(true);
      else setIsLoading(true);
      setError(null);

      const profRes = await api.bloodbank.getProfile();
      const activeBb = profRes.success ? profRes.bloodbank : getStoredBloodBank();

      if (activeBb) {
        setBloodBank(activeBb);
        const res = await api.bloodbank.getUnits(activeBb.bloodbankid);
        if (res.success) {
          setUnits(res.units || []);
        } else {
          setUnits([]);
        }
      } else {
        setError("Facility authentication profile not found. Please re-login.");
      }
    } catch (err: any) {
      setError(err?.message || "Failed to load blood units");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Derived metrics
  const metrics = useMemo(() => {
    const total = units.length;
    const quarantined = units.filter((u) => u.status === "QUARANTINED").length;
    const available = units.filter((u) => u.status === "AVAILABLE").length;
    const reserved = units.filter((u) => u.status === "RESERVED" || u.status === "DISPATCHED").length;
    const discarded = units.filter((u) => u.status === "DISCARDED" || u.status === "EXPIRED").length;
    return { total, quarantined, available, reserved, discarded };
  }, [units]);

  // Filtered unit list
  const filteredUnits = useMemo(() => {
    return units.filter((u) => {
      if (statusFilter !== "ALL" && u.status !== statusFilter) return false;
      if (groupFilter !== "ALL") {
        const normalized = formatBloodGroup(u.bloodgroup);
        if (normalized !== groupFilter && u.bloodgroup !== groupFilter) return false;
      }
      if (componentFilter !== "ALL" && u.bloodcomponent !== componentFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const barcode = u.unitbarcode?.toLowerCase() || "";
        const din = u.donationidentificationnumber?.toLowerCase() || "";
        const bin = u.storagebinlocation?.toLowerCase() || "";
        const group = formatBloodGroup(u.bloodgroup).toLowerCase();
        if (!barcode.includes(q) && !din.includes(q) && !bin.includes(q) && !group.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [units, statusFilter, groupFilter, componentFilter, searchQuery]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#F3E9D1] pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/bloodbank/dashboard"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#317786] hover:text-[#053845] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
          <h1 className="text-2xl font-extrabold text-[#053845] tracking-tight flex items-center gap-2.5">
            <Boxes className="w-7 h-7 text-[#317786]" />
            <span>Blood Unit Traceability</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            End-to-end individual unit tracking, ISBT barcodes, cold-chain lifecycle & chain-of-custody records.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-[#F3E9D1] hover:bg-[#FAF6EE] shadow-2xs transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#317786] ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <Link
            href="/bloodbank/screening"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white bg-[#053845] hover:bg-[#053845]/90 shadow-2xs transition-all"
          >
            <FlaskConical className="w-3.5 h-3.5 text-teal-300" />
            <span>Screening Desk</span>
          </Link>

          <Link
            href="/bloodbank/dispatch"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white bg-[#317786] hover:bg-[#317786]/90 shadow-2xs transition-all"
          >
            <Truck className="w-3.5 h-3.5 text-white" />
            <span>Dispatch & Logistics</span>
          </Link>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700 font-bold ml-2">
            Dismiss
          </button>
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-500 hover:text-emerald-700 font-bold ml-2">
            Dismiss
          </button>
        </div>
      )}

      {/* Metrics Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-[#F3E9D1] shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Units</span>
          <span className="text-2xl font-black text-[#053845] mt-1 block">{metrics.total}</span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Cataloged Barcodes</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#F3E9D1] shadow-2xs">
          <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">Quarantined</span>
          <span className="text-2xl font-black text-amber-600 mt-1 block">{metrics.quarantined}</span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Pending 5-Panel TTI</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#F3E9D1] shadow-2xs">
          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">Available</span>
          <span className="text-2xl font-black text-emerald-700 mt-1 block">{metrics.available}</span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Screened & Clear</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#F3E9D1] shadow-2xs">
          <span className="text-[11px] font-bold text-[#317786] uppercase tracking-wider block">Allocated / Transit</span>
          <span className="text-2xl font-black text-[#317786] mt-1 block">{metrics.reserved}</span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Reserved / Dispatched</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#F3E9D1] shadow-2xs">
          <span className="text-[11px] font-bold text-rose-500 uppercase tracking-wider block">Discarded / Expired</span>
          <span className="text-2xl font-black text-rose-600 mt-1 block">{metrics.discarded}</span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Reagent / Cold Breach</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#F3E9D1] shadow-2xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Barcode, DIN, Bin Location..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#F3E9D1] text-xs focus:outline-none focus:ring-2 focus:ring-[#317786]/30 text-[#053845] bg-[#FAF6EE]/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#F3E9D1] text-xs font-semibold text-[#053845] bg-white focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="QUARANTINED">Quarantined (Pending)</option>
            <option value="AVAILABLE">Available (Cleared)</option>
            <option value="RESERVED">Reserved</option>
            <option value="DISPATCHED">Dispatched</option>
            <option value="TRANSFUSED">Transfused</option>
            <option value="DISCARDED">Discarded</option>
          </select>

          {/* Blood Group Filter */}
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#F3E9D1] text-xs font-semibold text-[#053845] bg-white focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Blood Groups</option>
            <option value="A+">A+</option>
            <option value="A-">A-</option>
            <option value="B+">B+</option>
            <option value="B-">B-</option>
            <option value="AB+">AB+</option>
            <option value="AB-">AB-</option>
            <option value="O+">O+</option>
            <option value="O-">O-</option>
          </select>

          {/* Component Filter */}
          <select
            value={componentFilter}
            onChange={(e) => setComponentFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#F3E9D1] text-xs font-semibold text-[#053845] bg-white focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Components</option>
            <option value="WHOLE_BLOOD">Whole Blood</option>
            <option value="RBC">Packed Red Cells (RBC)</option>
            <option value="PLATELETS">Platelets</option>
            <option value="PLASMA">Plasma (FFP)</option>
          </select>
        </div>
      </div>

      {/* Main Units Table / Cards */}
      <div className="bg-white rounded-2xl border border-[#F3E9D1] shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-[#F3E9D1] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#053845] uppercase tracking-wider">
              Traceable Unit Inventory ({filteredUnits.length})
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            Click unit barcode to view custodial lifecycle
          </span>
        </div>

        {isLoading ? (
          <div className="py-20 text-center">
            <RefreshCw className="w-8 h-8 text-[#317786] animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-500 font-medium">Loading unit traceability ledger...</p>
          </div>
        ) : filteredUnits.length === 0 ? (
          <div className="py-16 text-center max-w-sm mx-auto px-4">
            <Boxes className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#053845]">No blood units match filters</h3>
            <p className="text-xs text-slate-500 mt-1">
              {searchQuery || statusFilter !== "ALL" || groupFilter !== "ALL"
                ? "Try adjusting your search criteria or resetting filters."
                : "No individual traceable units have been intake logged yet."}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <Link
                href="/bloodbank/inventory"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[#053845] bg-[#FAF6EE] border border-[#F3E9D1] hover:bg-[#F3E9D1]/50 transition-all"
              >
                Go to Inventory
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF6EE] text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-[#F3E9D1]">
                  <th className="py-3 px-4">Barcode & DIN</th>
                  <th className="py-3 px-4">Blood Group</th>
                  <th className="py-3 px-4">Component</th>
                  <th className="py-3 px-4">Volume</th>
                  <th className="py-3 px-4">Storage Bin</th>
                  <th className="py-3 px-4">TTI Screening</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">Lifecycle Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3E9D1]/60 text-xs text-[#053845]">
                {filteredUnits.map((u) => {
                  const isExp = u.expirydate ? new Date(u.expirydate).getTime() < Date.now() : false;
                  const screeningPassed = u.ttiscreeningstatus === "PASSED";
                  const screeningFailed = u.ttiscreeningstatus === "FAILED";

                  return (
                    <tr key={u.unitid} className="hover:bg-[#FAF6EE]/40 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#053845]">
                        <div className="flex items-center gap-1.5">
                          <Barcode className="w-4 h-4 text-[#317786] shrink-0" />
                          <span>{u.unitbarcode || "UNREGISTERED"}</span>
                        </div>
                        {u.donationidentificationnumber && (
                          <span className="text-[10px] text-slate-400 block font-normal">
                            DIN: {u.donationidentificationnumber}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-50 text-rose-700 border border-rose-200">
                          <Droplets className="w-3 h-3 text-rose-500" />
                          {formatBloodGroup(u.bloodgroup)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-medium text-slate-700">
                        {formatComponentLabel(u.bloodcomponent)}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {u.volume_ml ? `${u.volume_ml} ml` : "450 ml"}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                        <span className="bg-[#FAF6EE] px-2 py-0.5 rounded border border-[#F3E9D1]">
                          {u.storagebinlocation || "SHELF-01"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {screeningPassed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Passed (Clear)
                          </span>
                        ) : screeningFailed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            Failed (Reactive)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3.5 h-3.5" />
                            Pending Screening
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`block font-medium ${isExp ? "text-rose-600 font-bold" : "text-slate-600"}`}>
                          {u.expirydate ? formatDate(u.expirydate) : "—"}
                        </span>
                        {isExp && (
                          <span className="text-[10px] text-rose-500 uppercase font-bold tracking-tight block">
                            Expired
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {u.status === "AVAILABLE" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-100 text-emerald-800">
                            Available
                          </span>
                        ) : u.status === "QUARANTINED" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-100 text-amber-800">
                            Quarantined
                          </span>
                        ) : u.status === "RESERVED" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-blue-100 text-blue-800">
                            Reserved
                          </span>
                        ) : u.status === "DISPATCHED" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-purple-100 text-purple-800">
                            Dispatched
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 text-slate-700">
                            {u.status}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {u.status === "QUARANTINED" ? (
                          <Link
                            href="/bloodbank/screening"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-colors"
                          >
                            <FlaskConical className="w-3 h-3" />
                            <span>Screen</span>
                          </Link>
                        ) : u.status === "AVAILABLE" ? (
                          <Link
                            href="/bloodbank/dispatch"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-[#317786] bg-[#FAF6EE] border border-[#F3E9D1] hover:bg-[#F3E9D1] transition-colors"
                          >
                            <Truck className="w-3 h-3" />
                            <span>Dispatch</span>
                          </Link>
                        ) : (
                          <Link
                            href="/bloodbank/dispatch"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-[#053845] transition-colors"
                          >
                            <span>Logs</span>
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
