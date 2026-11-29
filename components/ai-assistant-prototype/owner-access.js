/** Firebase Auth only; this module does not import Firestore or query case data. */
export function isOwnerAccount(user, ownerEmail) {
    const expected = String(ownerEmail || '').trim().toLocaleLowerCase('en');
    const actual = String(user?.email || '').trim().toLocaleLowerCase('en');
    return Boolean(expected && actual && expected === actual);
}

export async function waitForOwnerAuth(ownerEmail, { timeoutMs = 12000 } = {}) {
    if (!String(ownerEmail || '').trim()) return false;
    const [{ auth }, { onAuthStateChanged }] = await Promise.all([
        import('../../firebase/firebase-config.js'),
        import('firebase/auth')
    ]);
    return new Promise(resolve => {
        let settled = false;
        let unsubscribe = () => {};
        const finish = value => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            unsubscribe();
            resolve(value);
        };
        const timer = setTimeout(() => finish(false), timeoutMs);
        unsubscribe = onAuthStateChanged(auth, user => finish(isOwnerAccount(user, ownerEmail)), () => finish(false));
        if (settled) unsubscribe();
    });
}
