// Serialized in-app notices and confirmations. Only explicit acceptance resolves true.
export function createCaptainDialogQueue(publish) {
  let entries = [];
  let sequence = 0;
  const current = () => entries[0] || null;
  const emit = () => publish(current());
  return {
    enqueue(owner, request) {
      const duplicate = entries.find(entry => entry.owner === owner &&
        entry.kind === request.kind && entry.title === request.title && entry.message === request.message);
      if (duplicate) return duplicate.promise;
      let resolve;
      const promise = new Promise(done => { resolve = done; });
      entries.push({ ...request, owner, id: ++sequence, promise, resolve });
      if (entries.length === 1) emit();
      return promise;
    },
    settle(id, accepted) {
      if (current()?.id !== id) return false;
      const entry = entries.shift();
      entry.resolve(accepted === true);
      emit();
      return true;
    },
    cancelOwner(owner) {
      const before = current();
      const cancelled = entries.filter(entry => entry.owner === owner);
      entries = entries.filter(entry => entry.owner !== owner);
      cancelled.forEach(entry => entry.resolve(false));
      if (before !== current()) emit();
    },
    cancelAll() {
      const old = entries;
      entries = [];
      old.forEach(entry => entry.resolve(false));
      if (old.length) emit();
    },
    current,
  };
}