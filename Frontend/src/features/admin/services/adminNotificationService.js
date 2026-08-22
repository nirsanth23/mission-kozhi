import axios from 'axios';

const API_URL = "/api/admin/notifications";

export const getNotifications = async () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    const res = await axios.get(API_URL, {
        headers: { Authorization: `Bearer ${session?.token}` }
    });
    return res.data;
};

export const getUnreadNotifications = async () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    const res = await axios.get(`${API_URL}/unread`, {
        headers: { Authorization: `Bearer ${session?.token}` }
    });
    return res.data;
};

export const markAsRead = async (id) => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    await axios.put(`${API_URL}/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${session?.token}` }
    });
};

export const markAllAsRead = async () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    await axios.put(`${API_URL}/mark-all-read`, {}, {
        headers: { Authorization: `Bearer ${session?.token}` }
    });
};

export const markReadByKeyword = async (keyword) => {
    try {
        if (!keyword) return;
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        await axios.put(`${API_URL}/mark-read-by-keyword`, null, {
            params: { keyword },
            headers: { Authorization: `Bearer ${session?.token}` }
        });
        window.dispatchEvent(new Event("admin_notifications_updated"));
    } catch (e) {
        console.error("Failed to mark notifications read by keyword:", e);
    }
};

export const createNotification = async (notification) => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    const res = await axios.post(API_URL, notification, {
        headers: { Authorization: `Bearer ${session?.token}` }
    });
    return res.data;
};

export const resolveAdminNotificationRoute = (notif) => {
    if (!notif) return "/admin";
    if (notif.route) return notif.route;
    if (notif.link) return notif.link;
    if (notif.path) return notif.path;

    const type = (notif.type || "").toUpperCase();
    const title = (notif.title || "").toLowerCase();
    const msg = (notif.message || "").toLowerCase();
    const fullText = `${type} ${title} ${msg}`;

    // 1. Blood Bank / Blood requests / Blood donors
    if (
        type === "BLOOD_REQUEST" ||
        type === "BLOOD_BANK" ||
        fullText.includes("blood") ||
        fullText.includes("donor")
    ) {
        return "/admin/blood-bank";
    }

    // 2. Pending Stock / Supply Requests (from Nurses, Pharmacists, Departments)
    if (
        type === "STOCK_REQUEST" ||
        type === "SUPPLY_REQUEST" ||
        type === "NURSE_SUPPLY_REQUEST" ||
        type === "PENDING_REQUEST" ||
        fullText.includes("supply request") ||
        fullText.includes("stock request") ||
        fullText.includes("nurse supply") ||
        fullText.includes("pending request") ||
        fullText.includes("requisition") ||
        (fullText.includes("request") && (fullText.includes("stock") || fullText.includes("supplies") || fullText.includes("item") || fullText.includes("equipment") || fullText.includes("medicine") || fullText.includes("pharmacy") || fullText.includes("nurse") || fullText.includes("ward")))
    ) {
        return "/admin/inventory-control/pending-requests";
    }

    // 3. Supplier Management / Orders
    if (
        type === "SUPPLIER_REQUEST" ||
        type === "SUPPLIER" ||
        type === "PURCHASE_ORDER" ||
        fullText.includes("supplier") ||
        fullText.includes("purchase order") ||
        fullText.includes("vendor")
    ) {
        return "/admin/inventory-control/suppliers";
    }

    // 4. Stock Analytics & Reports
    if (
        type === "STOCK_REPORT" ||
        type === "REPORT" ||
        fullText.includes("stock report") ||
        fullText.includes("stock analytics") ||
        fullText.includes("inventory analytics")
    ) {
        return "/admin/inventory-control/reports-analytics";
    }

    // 5. Inventory Control / General Stock / Low stock / Expired stock / Equipment Kept or Returned
    if (
        type === "INVENTORY" ||
        type === "LOW_STOCK" ||
        type === "EXPIRED_STOCK" ||
        type === "EQUIPMENT_KEPT" ||
        type === "EQUIPMENT_RETURN" ||
        type === "EQUIPMENT" ||
        fullText.includes("low stock") ||
        fullText.includes("out of stock") ||
        fullText.includes("expired stock") ||
        fullText.includes("stock level") ||
        fullText.includes("inventory") ||
        fullText.includes("replenishment") ||
        fullText.includes("equipment kept") ||
        fullText.includes("kept in nurse") ||
        fullText.includes("kept in the nurse room") ||
        fullText.includes("equipment returned") ||
        fullText.includes("nurse room")
    ) {
        return "/admin/inventory-control";
    }

    // 6. User Management / Staff accounts / Registrations / First login
    if (
        type === "FIRST_LOGIN" ||
        type === "USER_REGISTERED" ||
        type === "USER_LOGIN" ||
        type === "STAFF" ||
        type === "USER" ||
        fullText.includes("first login") ||
        fullText.includes("logged in") ||
        fullText.includes("registered") ||
        fullText.includes("new account") ||
        fullText.includes("staff member") ||
        fullText.includes("user account")
    ) {
        if (fullText.includes("doctor")) return "/admin/management/doctors";
        if (fullText.includes("nurse")) return "/admin/management/nurses";
        if (fullText.includes("pharmacist")) return "/admin/management/pharmacists";
        if (fullText.includes("receptionist")) return "/admin/management/receptionists";
        if (fullText.includes("lab") || fullText.includes("technician")) return "/admin/management/lab-technicians";
        return "/admin/management/users";
    }

    // 7. Ward & Beds
    if (
        type === "WARD" ||
        type === "BED" ||
        fullText.includes("ward") ||
        fullText.includes("bed") ||
        fullText.includes("admission") ||
        fullText.includes("admitted") ||
        fullText.includes("discharge")
    ) {
        return "/admin/ward";
    }

    // 8. Billing & Invoices
    if (
        type === "BILLING" ||
        type === "INVOICE" ||
        type === "PAYMENT" ||
        fullText.includes("billing") ||
        fullText.includes("invoice") ||
        fullText.includes("payment")
    ) {
        return "/admin/billing";
    }

    // 9. Insurance Claims
    if (
        type === "INSURANCE" ||
        type === "CLAIM" ||
        fullText.includes("insurance") ||
        fullText.includes("claim")
    ) {
        return "/admin/insurance-claims";
    }

    // 10. Ambulance Management
    if (
        type === "AMBULANCE" ||
        fullText.includes("ambulance") ||
        fullText.includes("emergency transport")
    ) {
        return "/admin/ambulance";
    }

    // 11. Operation Theatre
    if (
        type === "OPERATION_THEATRE" ||
        type === "SURGERY" ||
        fullText.includes("operation theatre") ||
        fullText.includes("surgery") ||
        fullText.includes("ot schedule") ||
        fullText.includes("theatre")
    ) {
        return "/admin/operation-theatre";
    }

    // 12. Assets Management
    if (
        type === "ASSET" ||
        fullText.includes("asset") ||
        fullText.includes("equipment maintenance")
    ) {
        return "/admin/assets";
    }

    // 13. Waste & Disposal Management
    if (
        type === "WASTE" ||
        type === "DISPOSAL" ||
        fullText.includes("waste") ||
        fullText.includes("disposal")
    ) {
        return "/admin/inventory-control/disposal-dispatch";
    }

    // 14. Department & Lab Settings
    if (
        type === "DEPARTMENT" ||
        fullText.includes("department") ||
        fullText.includes("lab test") ||
        fullText.includes("pricing")
    ) {
        return "/admin/settings/department-lab";
    }

    // 15. Security Settings
    if (
        type === "SECURITY" ||
        fullText.includes("security") ||
        fullText.includes("password") ||
        fullText.includes("mfa")
    ) {
        return "/admin/settings/security";
    }

    // 16. Linen & Laundry
    if (
        type === "LINEN" ||
        type === "LAUNDRY" ||
        fullText.includes("linen") ||
        fullText.includes("laundry")
    ) {
        return "/admin/linen-laundry";
    }

    // 17. General Fallbacks
    if (fullText.includes("medicine")) {
        return "/admin/inventory-control";
    }

    if (fullText.includes("request")) {
        return "/admin/inventory-control/pending-requests";
    }

    return "/admin/dashboard";
};
