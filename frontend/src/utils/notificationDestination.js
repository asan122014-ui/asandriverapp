const id = (value) => /^[a-f\d]{24}$/i.test(String(value || "")) ? String(value) : null;
export function notificationDestination(notification, role = "parent") {
  const source = notification?.notification || notification || {};
  const data = { ...(source.meta || {}), ...(source.data || {}) };
  const type = String(data.notificationKey || source.notificationKey || data.type || source.type || "").toLowerCase();
  if (role === "driver") {
    if (["captain_availability_confirm","captain_customer_coming","captain_customer_not_coming"].includes(type)) return "/daily-attendance";
    if (/^captain_(route_|duty_schedule|upcoming_duty|today_ride_cancelled)/.test(type)) return "/trips";
    if (/^captain_customer_|^captain_(attendance_updated|holiday_recorded)$/.test(type)) return "/trips?view=customers";
    if (type === "captain_renewal_offer") return "/dashboard";
    if (/^captain_(new_ride_request|request_)/.test(type)) return "/dashboard";
    if (/^captain_(account_|application_|document_)/.test(type)) return "/profile";
    if (/^captain_(service_renewed|booking_confirmed)$/.test(type)) return "/payments";
    if (/^captain_duty_completed$/.test(type)) return "/trips";
    if (/^captain_(urgent_safety_alert|verification_required)$/.test(type)) return "/notifications";
    if (/payment|invoice|payout/.test(type)) return "/payments";
    if (/booking|driver_request|driver_assigned/.test(type) || data.requestId) return "/dashboard";
    if (/trip_ended|trip_completed|trip_cancelled/.test(type)) return "/trips";
    if (/trip|pickup|drop|approach|arrived|emergency/.test(type)) return "/activetrip";
    return "/notifications";
  }
  if (id(data.invoiceId)) return `/invoice/${id(data.invoiceId)}`;
  if (id(data.bookingId)) return `/booking-payment/${id(data.bookingId)}`;
  if (/trip_ended|trip_completed|trip_cancelled/.test(type)) return "/app?tab=trips";
  if (/trip|pickup|drop|approach|arrived|emergency/.test(type)) return "/app?tab=tracking";
  return "/app?tab=notifications";
}
