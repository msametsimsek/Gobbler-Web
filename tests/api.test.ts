/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AxiosError,
  AxiosHeaders,
  type InternalAxiosRequestConfig,
  type AxiosAdapter,
} from 'axios';
import { configureAuth, API_BASE } from '../src/services/api/http';
import {
  getGobblerForkliftGetList,
  postGobblerAuthLogin,
  putGobblerForkliftEventAcknowledge,
  getGobblerDashboardGetSummary,
  getGobblerTelemetryGetList,
  getGobblerMaintenanceGetList,
  getGobblerForkliftEventGetList,
} from '../src/services/generated/gobbler';
const response = (config: InternalAxiosRequestConfig, data: unknown, status = 200) => ({
  data,
  status,
  statusText: String(status),
  headers: {},
  config,
});
test('Orval exact gateway paths, bearer, dotted pagination, and raw payload', async () => {
  configureAuth(
    () => 'example-token',
    async () => false,
  );
  const adapter: AxiosAdapter = async (c) => {
    assert.equal(c.baseURL, API_BASE);
    assert.equal(c.url, '/gobbler/Forklift/GetList');
    assert.equal(c.headers.get('Authorization'), 'Bearer example-token');
    assert.equal(c.params['PageRequest.Page'], 2);
    assert.equal(c.params['PageRequest.PageSize'], 20);
    return response(c, { index: 2, items: [] });
  };
  assert.deepEqual(
    await getGobblerForkliftGetList(
      { 'PageRequest.Page': 2, 'PageRequest.PageSize': 20 },
      { adapter },
    ),
    { index: 2, items: [] },
  );
});
test('login does not carry bearer and uses declared request body', async () => {
  configureAuth(
    () => 'old-token',
    async () => false,
  );
  const adapter: AxiosAdapter = async (c) => {
    assert.equal(c.url, '/gobbler/Auth/Login');
    assert.equal(c.headers.get('Authorization'), undefined);
    assert.deepEqual(JSON.parse(c.data), { email: 'demo@example.test', password: 'dummy' });
    return response(c, {});
  };
  await postGobblerAuthLogin({ email: 'demo@example.test', password: 'dummy' }, { adapter });
});
test('ack body uses generated schema', async () => {
  configureAuth(
    () => 'test-token',
    async () => false,
  );
  await putGobblerForkliftEventAcknowledge(
    { id: 42, note: 'test' },
    {
      adapter: async (c) => {
        assert.equal(c.url, '/gobbler/ForkliftEvent/Acknowledge');
        assert.deepEqual(JSON.parse(c.data), { id: 42, note: 'test' });
        return response(c, { id: 42, isAcknowledged: true });
      },
    },
  );
});
test('single refresh retries 401 with new token', async () => {
  let token = 'old';
  let renewals = 0;
  configureAuth(
    () => token,
    async () => {
      renewals++;
      await new Promise((r) => setTimeout(r, 5));
      token = 'new';
      return true;
    },
  );
  const adapter: AxiosAdapter = async (c) => {
    if (c.headers.get('Authorization') === 'Bearer old')
      throw new AxiosError('401', 'ERR_BAD_REQUEST', c, undefined, response(c, {}, 401));
    return response(c, { totalForklifts: 8 });
  };
  const r = await Promise.all([
    getGobblerDashboardGetSummary(undefined, { adapter }),
    getGobblerDashboardGetSummary(undefined, { adapter }),
  ]);
  assert.equal(renewals, 1);
  assert.equal(r[0].totalForklifts, 8);
  assert.equal(r[1].totalForklifts, 8);
});

test('machine histories use only generated scoped endpoint fields', async () => {
  const auth = 'machine-history-test';
  configureAuth(
    () => auth,
    async () => false,
  );
  const paths = [
    '/gobbler/Telemetry/GetList',
    '/gobbler/Maintenance/GetList',
    '/gobbler/ForkliftEvent/GetList',
  ];
  const requests: Array<{ url?: string; params: Record<string, unknown> }> = [];
  const adapter: AxiosAdapter = async (c) => {
    assert.equal(c.headers.get('Authorization'), 'Bearer ' + auth);
    requests.push({ url: c.url, params: c.params });
    return response(c, { items: [], index: 1, hasNext: false });
  };
  const page = { ForkliftId: 42, 'PageRequest.Page': 1, 'PageRequest.PageSize': 20 };
  await getGobblerTelemetryGetList(
    { ...page, StartDate: '2026-12-20T14:00:00.000Z', EndDate: '2026-12-21T14:00:00.000Z' },
    { adapter },
  );
  await getGobblerMaintenanceGetList(page, { adapter });
  await getGobblerForkliftEventGetList({ ...page, OnlyOpen: true }, { adapter });
  assert.deepEqual(
    requests.map((r) => r.url),
    paths,
  );
  assert.deepEqual(requests[0].params, {
    ...page,
    StartDate: '2026-12-20T14:00:00.000Z',
    EndDate: '2026-12-21T14:00:00.000Z',
  });
  assert.deepEqual(requests[1].params, page);
  assert.deepEqual(requests[2].params, { ...page, OnlyOpen: true });
});

test('manager report and fleet shortcuts use declared summary and list filters', async () => {
  const { reportParams, fleetFilterParams, eventFilterParams } =
    await import('../src/domain/fleetReports');
  configureAuth(
    () => 'report-test-token',
    async () => false,
  );
  const seen: Array<{ url?: string; params: unknown }> = [];
  const adapter: AxiosAdapter = async (c) => {
    assert.equal(c.headers.get('Authorization'), 'Bearer report-test-token');
    seen.push({ url: c.url, params: c.params });
    return response(c, {});
  };
  const params = reportParams('7 gün', Date.parse('2026-12-21T14:00:00Z'), 9);
  await getGobblerDashboardGetSummary(params, { adapter });
  const page = { 'PageRequest.Page': 0, 'PageRequest.PageSize': 20 };
  await getGobblerForkliftGetList({ ...page, ...fleetFilterParams('Bakım zamanı') }, { adapter });
  await getGobblerForkliftGetList({ ...page, ...fleetFilterParams('Açık olay') }, { adapter });
  await getGobblerForkliftEventGetList({ ...page, ...eventFilterParams('Kritik') }, { adapter });
  assert.deepEqual(seen, [
    {
      url: '/gobbler/Dashboard/GetSummary',
      params: {
        CustomerId: 9,
        StartDate: '2026-12-14T14:00:00.000Z',
        EndDate: '2026-12-21T14:00:00.000Z',
      },
    },
    { url: '/gobbler/Forklift/GetList', params: { ...page, MaintenanceDue: true } },
    { url: '/gobbler/Forklift/GetList', params: { ...page, HasOpenEvents: true } },
    {
      url: '/gobbler/ForkliftEvent/GetList',
      params: { ...page, OnlyOpen: true, Severity: 'critical' },
    },
  ]);
});
