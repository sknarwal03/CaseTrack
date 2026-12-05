import test from 'node:test';
import assert from 'node:assert/strict';
import { createFixture, record, token, response, deferred, settle } from './helpers/admin-users-fixture.mjs';

for (const count of [0, 1, 49, 50, 51, 100, 101, 250]) {
    test(`${count} users: all unique users reachable in pages of 50`, async () => {
        const fixture = createFixture(async url => {
            assert.equal(url.searchParams.get('limit'), '50');
            const cursor = url.searchParams.get('pageToken');
            const start = cursor ? Number(Buffer.from(cursor, 'base64url').toString()) : 0;
            const end = Math.min(start + 50, count);
            return response(Array.from({ length: end - start }, (_, i) => record(start + i)), end < count ? token(end) : null);
        });
        fixture.start(); await settle();
        while (!fixture.elements.get('adminUsersLoadMore').hidden) {
            const prior = fixture.uids();
            fixture.click('adminUsersLoadMore'); await settle();
            assert.deepEqual(fixture.uids().slice(0, prior.length), prior);
        }
        assert.equal(fixture.rows().length, count);
        assert.equal(fixture.requests.length, Math.max(1, Math.ceil(count / 50)));
        assert.equal(fixture.elements.get('adminUsersTableBody').attributes['aria-busy'], 'false');
        assert.equal(fixture.elements.get('adminUsersRefresh').disabled, false);
        if (!count) assert.match(fixture.elements.get('adminUsersStatus').textContent, /No user-role/);
    });
}

test('50 users with a continuation token keeps Load More visible', async () => {
    const f = createFixture(async () => response(Array.from({ length: 50 }, (_, i) => record(i)), token(50)));
    f.start(); await settle();
    assert.equal(f.elements.get('adminUsersLoadMore').hidden, false);
    assert.equal(f.elements.get('adminUsersLoadMore').disabled, false);
});

test('duplicate UIDs within and across pages are ignored and count remains unique', async () => {
    const f = createFixture(async url => url.searchParams.has('pageToken')
        ? response([record(1), record(2), record(2)]) : response([record(0), record(0), record(1)], token(2)));
    f.start(); await settle(); f.click('adminUsersLoadMore'); await settle();
    assert.deepEqual(f.uids(), [0, 1, 2].map(i => record(i).uid));
    assert.equal(f.elements.get('adminUsersStatus').textContent, 'Showing 3 user-role records.');
});

test('network failure preserves rows and cursor; Retry resumes the failed page', async () => {
    let fail = true;
    const f = createFixture(async url => {
        if (!url.searchParams.has('pageToken')) return response([record(0)], token(1));
        if (fail) throw new Error('synthetic-offline');
        return response([record(1)]);
    });
    f.start(); await settle(); f.click('adminUsersLoadMore'); await settle();
    assert.equal(f.rows().length, 1);
    assert.equal(f.elements.get('adminUsersRetry').hidden, false);
    assert.equal(f.elements.get('adminUsersLoadMore').hidden, false);
    assert.equal(f.elements.get('adminUsersLoadMore').disabled, false);
    fail = false; f.click('adminUsersRetry'); await settle();
    assert.equal(f.rows().length, 2);
    assert.equal(f.requests[1].url, f.requests[2].url);
});

test('double-clicks do not issue concurrent requests and busy state is restored', async () => {
    const pending = deferred();
    const f = createFixture(async url => url.searchParams.has('pageToken') ? pending.promise : response([record(0)], token(1)));
    f.start(); await settle(); f.click('adminUsersLoadMore'); f.click('adminUsersLoadMore'); await settle();
    assert.equal(f.requests.length, 2);
    assert.equal(f.elements.get('adminUsersLoadMore').disabled, true);
    assert.match(f.elements.get('adminUsersLoadMore').textContent, /Loading more/);
    assert.equal(f.elements.get('adminUsersRetry').disabled, true);
    assert.equal(f.elements.get('adminUsersTableBody').attributes['aria-busy'], 'true');
    pending.resolve(response([record(1)])); await settle();
    assert.equal(f.rows().length, 2);
    assert.equal(f.elements.get('adminUsersRefresh').disabled, false);
});

for (const staleOutcome of ['success', 'error', 'forbidden', 'json']) {
    test(`refresh discards stale ${staleOutcome} response before starting replacement`, async () => {
        const pending = deferred(); let initialRequests = 0;
        const f = createFixture(async url => {
            if (!url.searchParams.has('pageToken')) return response([record(++initialRequests * 10)], token(1));
            if (staleOutcome === 'json') return { status: 200, ok: true, json: () => pending.promise };
            return pending.promise;
        });
        f.start(); await settle(); f.click('adminUsersLoadMore'); await settle();
        f.refresh(); f.refresh();
        assert.equal(f.requests[1].options.signal.aborted, true);
        if (staleOutcome === 'error') pending.reject(new Error('stale-network-failure'));
        else if (staleOutcome === 'json') pending.resolve({ users: [record(99)], nextPageToken: null });
        else pending.resolve(response([record(99)], null, staleOutcome === 'forbidden' ? 403 : 200));
        await settle();
        assert.deepEqual(f.uids(), [record(20).uid]);
        assert.equal(f.elements.get('adminPanelContent').hidden, false);
        assert.equal(f.elements.get('adminUsersRetry').hidden, true);
        assert.equal(f.requests.length, 3);
    });
}

test('backend rejects cursor: preserve rows, disable invalid continuation, Reload users recovers', async () => {
    const f = createFixture(async url => url.searchParams.has('pageToken') ? response([], null, 400) : response([record(0)], token(1)));
    f.start(); await settle(); f.click('adminUsersLoadMore'); await settle();
    assert.equal(f.rows().length, 1);
    assert.equal(f.elements.get('adminUsersLoadMore').hidden, false);
    assert.equal(f.elements.get('adminUsersLoadMore').disabled, true);
    assert.equal(f.elements.get('adminUsersRetry').textContent, 'Reload users');
    f.click('adminUsersRetry'); await settle();
    assert.equal(new URL(f.requests.at(-1).url).searchParams.has('pageToken'), false);
    assert.equal(f.elements.get('adminUsersLoadMore').disabled, false);
});

for (const nextToken of ['', 'invalid/token', token(1)]) {
    test(`malformed or repeated continuation ${JSON.stringify(nextToken)} preserves prior rows`, async () => {
        const f = createFixture(async url => url.searchParams.has('pageToken')
            ? response([record(1)], nextToken) : response([record(0)], token(1)));
        f.start(); await settle(); f.click('adminUsersLoadMore'); await settle();
        assert.equal(f.rows().length, 1);
        assert.equal(f.elements.get('adminUsersRetry').hidden, false);
    });
}

test('empty page with continuation is not mistaken for exhaustion', async () => {
    const f = createFixture(async url => url.searchParams.has('pageToken') ? response([record(0)]) : response([], token(1)));
    f.start(); await settle(); assert.equal(f.elements.get('adminUsersLoadMore').hidden, false);
    f.click('adminUsersLoadMore'); await settle(); assert.equal(f.rows().length, 1);
});

test('401 refreshes token once; persistent 401 stays denied', async () => {
    const f = createFixture(async () => response([], null, 401));
    f.start(); await settle(); assert.equal(f.requests.length, 2);
    assert.equal(f.elements.get('adminPanelContent').hidden, true);
    assert.match(f.elements.get('adminPanelAccessStatus').textContent, /authenticated/);
});

test('403 denies access and clears loaded records on subsequent requests', async () => {
    const f = createFixture(async url => url.searchParams.has('pageToken') ? response([], null, 403) : response([record(0)], token(1)));
    f.start(); await settle(); f.click('adminUsersLoadMore'); await settle();
    assert.equal(f.rows().length, 0);
    assert.equal(f.elements.get('adminPanelContent').hidden, true);
    assert.equal(f.elements.get('adminUsersLoadMore').hidden, true);
});

test('sign-out invalidates an outstanding response', async () => {
    const pending = deferred(); const f = createFixture(async () => pending.promise);
    f.start(); await settle(); f.signOut(); pending.resolve(response([record(99)], token(1))); await settle();
    assert.equal(f.rows().length, 0);
    assert.equal(f.elements.get('adminPanelContent').hidden, true);
});

test('initial network failure can be retried without an accidental continuation', async () => {
    let fail = true;
    const f = createFixture(async () => { if (fail) throw new Error('offline'); return response([record(0)]); });
    f.start(); await settle();
    assert.equal(f.elements.get('adminPanelContent').hidden, true);
    assert.equal(f.elements.get('adminPanelAccessRetry').hidden, false);
    fail = false; f.click('adminPanelAccessRetry'); await settle();
    assert.deepEqual(f.uids(), [record(0).uid]);
    assert.equal(new URL(f.requests.at(-1).url).searchParams.has('pageToken'), false);
});

test('an abort-aware fetch releases the request lock and runs the queued refresh', async () => {
    let firstPage = 0;
    const f = createFixture(async (url, { signal }) => {
        if (!url.searchParams.has('pageToken')) return response([record(++firstPage)], token(1));
        return new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
    });
    f.start(); await settle(); f.click('adminUsersLoadMore'); await settle(); f.refresh(); await settle();
    assert.equal(f.requests.length, 3);
    assert.deepEqual(f.uids(), [record(2).uid]);
    assert.equal(f.elements.get('adminUsersLoadMore').disabled, false);
});

test('successful forced token refresh preserves the requested page', async () => {
    let attempt = 0;
    const f = createFixture(async url => {
        if (!url.searchParams.has('pageToken')) return response([record(0)], token(1));
        return ++attempt === 1 ? response([], null, 401) : response([record(1)]);
    });
    f.start(); await settle(); f.click('adminUsersLoadMore'); await settle();
    assert.equal(f.rows().length, 2);
    assert.equal(f.requests[1].url, f.requests[2].url);
});

test('keyboard focus moves to Refresh when the final continuation disappears', async () => {
    const f = createFixture(async url => url.searchParams.has('pageToken') ? response([record(1)]) : response([record(0)], token(1)));
    f.start(); await settle();
    f.focus('adminUsersLoadMore');
    f.click('adminUsersLoadMore'); await settle();
    assert.equal(f.elements.get('adminUsersLoadMore').hidden, true);
    assert.equal(f.elements.get('adminUsersRefresh').focused, true);
});

test('an earlier continuation token cannot create a pagination cycle', async () => {
    let next = 0;
    const f = createFixture(async () => [response([record(0)], token(1)), response([record(1)], token(2)), response([record(2)], token(1))][next++]);
    f.start(); await settle(); f.click('adminUsersLoadMore'); await settle(); f.click('adminUsersLoadMore'); await settle();
    assert.deepEqual(f.uids(), [record(0).uid, record(1).uid]);
    assert.equal(f.elements.get('adminUsersRetry').hidden, false);
});

test('subsequent HTTP 500 preserves loaded users and re-enables retry controls', async () => {
    const f = createFixture(async url => url.searchParams.has('pageToken') ? response([], null, 500) : response([record(0)], token(1)));
    f.start(); await settle(); f.click('adminUsersLoadMore'); await settle();
    assert.deepEqual(f.uids(), [record(0).uid]);
    assert.equal(f.elements.get('adminUsersRetry').hidden, false);
    assert.equal(f.elements.get('adminUsersRetry').disabled, false);
    assert.equal(f.elements.get('adminUsersLoadMore').disabled, false);
});
