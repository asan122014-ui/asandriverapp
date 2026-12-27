const validId = id => /^[a-f\d]{24}$/i.test(String(id || ""));
export const pushNoticeId = payload => {
  const source = payload?.notification || payload || {};
  const id = source.data?.notificationId || source._id || payload?.data?.notificationId;
  return validId(id) ? String(id).toLowerCase() : null;
};
export function createCaptainNoticeTracker() {
  const seen = new Set(), pending = new Set();
  let initialized = false;
  return {
    request(payload) {
      const id = pushNoticeId(payload);
      if (id && !seen.has(id)) pending.add(id);
    },
    receive(rows) {
      if (!Array.isArray(rows)) return [];
      const fresh = [];
      for (const row of rows) {
        if (!validId(row?._id)) continue;
        const id = row._id.toLowerCase();
        if (seen.has(id)) continue;
        if (pending.has(id) || initialized) {
          fresh.push({ ...row, _id: id });
        }
        seen.add(id); pending.delete(id);
      }
      initialized = true;
      // The endpoint provides the latest 50 rows; keep a bounded history.
      while (seen.size > 1000) seen.delete(seen.values().next().value);
      while (pending.size > 100) pending.delete(pending.values().next().value);
      return fresh.reverse();
    }
  };
}