import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import assert from "node:assert/strict";
const server = await createServer({
  server: { middlewareMode: true, watch: null, hmr: false },
  logLevel: "error",
});
try {
  const [
    { Shell, Login },
    { Context: LiveContext },
    { Context: DemoContext },
    { Context: NavContext },
    { seed },
  ] = await Promise.all([
    server.ssrLoadModule("/src/web/App.tsx"),
    server.ssrLoadModule("/src/store/LiveProvider.tsx"),
    server.ssrLoadModule("/src/store/DemoProvider.tsx"),
    server.ssrLoadModule("/src/navigation/router.tsx"),
    server.ssrLoadModule("/src/domain/seed.ts"),
  ]);
  const noop = () => {},
    asyncNoop = async () => {};
  const state = seed();
  const live = {
    session: null,
    loading: false,
    login: asyncNoop,
    logout: asyncNoop,
    hub: "idle",
    revision: 0,
    bump: noop,
    storageWarning: false,
  };
  const demo = {
    state,
    role: "admin",
    connected: true,
    offline: false,
    loading: false,
    storageError: false,
    changeRole: noop,
    mutate: asyncNoop,
    reset: asyncNoop,
  };
  const el = React.createElement;
  const render = (
    name,
    params,
    mode = "demo",
    session = null,
    role = "admin",
  ) =>
    renderToStaticMarkup(
      el(
        LiveContext.Provider,
        { value: { ...live, session } },
        el(
          DemoContext.Provider,
          { value: { ...demo, role } },
          el(
            NavContext.Provider,
            {
              value: {
                route: { name, params, key: 1 },
                navigate: noop,
                goBack: noop,
              },
            },
            el(Shell, { mode, onDemo: noop, onExit: noop }),
          ),
        ),
      ),
    );
  const { MachineThumbnail, MachineHeroPhoto } = await server.ssrLoadModule(
    "/src/components/MachinePhoto.tsx",
  );
  for (const model of [
    "CONVECTA 320",
    "CONVECTA 420",
    "CONVECTA 430",
    "CONVECTA 435",
    "CONVECTA RT-160",
    "CONVECTA S-160",
  ]) {
    const thumbnail = renderToStaticMarkup(el(MachineThumbnail, { model }));
    assert.match(thumbnail, /width:82px;height:60px/);
    assert.match(thumbnail, /overflow:hidden/);
    assert.match(thumbnail, /object-fit:cover/);
    assert.match(thumbnail, /object-position:80% center/);
    assert.match(thumbnail, /width:100%;height:100%/);
    assert.doesNotMatch(thumbnail, /position:absolute/);
    const hero = renderToStaticMarkup(el(MachineHeroPhoto, { model }));
    assert.match(hero, /position:relative[^"]*aspect-ratio/);
    assert.match(hero, /Katalog görseli/);
  }
  const unknownModel = renderToStaticMarkup(
    el(MachineThumbnail, { model: "Başka marka" }),
  );
  assert.doesNotMatch(unknownModel, /<img/);
  assert.match(unknownModel, /<svg/);
  console.log("PASS six catalog thumbnails + hero overlay + unknown model");
  const { DataTable, Pill } = await server.ssrLoadModule(
    "/src/components/ui.tsx",
  );
  const headings = [
    "Makine / Seri no",
    "Müşteri / Tesis",
    "Bağlantı",
    "Akü",
    "Çalışma",
    "Açık olay",
    "Durum",
  ];
  const values = [
    "GBL-DEMO-2008EC-RT160",
    "MEGRIVA-DEMO test tesisi",
    "Çevrimdışı",
    "73%",
    "495,3 sa",
    "1",
    "Aktif",
  ];
  const table = renderToStaticMarkup(
    el(DataTable, {
      headers: headings,
      rows: [
        {
          key: 1,
          cells: values.map((v, i) =>
            i === 2 || i === 6 ? el(Pill, { label: v }) : v,
          ),
          onClick: noop,
          label: "Makine ayrıntısı",
        },
        { key: 2, cells: values },
      ],
    }),
  );
  assert.match(table, /class="responsive-table" role="table"/);
  for (const h of headings)
    assert.equal(
      table.split('aria-hidden="true">' + h + "</span>").length - 1,
      2,
    );
  for (const v of values) assert.ok(table.includes(v));
  assert.match(
    table,
    /class="mobile-action-label" aria-hidden="true">Detayı aç/,
  );
  assert.match(table, /class="table-action no-action"/);
  assert.equal((table.match(/<tbody role="rowgroup">/g) ?? []).length, 1);
  assert.equal((table.match(/role="cell"/g) ?? []).length, 16);
  const empty = renderToStaticMarkup(
    el(DataTable, { headers: headings, rows: [] }),
  );
  assert.match(empty, /Kayıt bulunamadı/);
  console.log(
    "PASS responsive table: single record markup, complete labels, all values and detail action, empty state",
  );
  const login = renderToStaticMarkup(
    el(LiveContext.Provider, { value: live }, el(Login, { onDemo: noop })),
  );
  assert.match(login, /Giriş yap/);
  assert.match(login, /type="password"/);
  assert.match(login, /class="auth-layout"/);
  assert.match(login, /<input(?=[^>]*name="email")(?=[^>]*type="email")[^>]*>/);
  assert.match(
    login,
    /<input(?=[^>]*name="password")(?=[^>]*type="password")[^>]*>/,
  );
  assert.match(login, /autoComplete="current-password"/i);
  assert.match(login, /aria-label="Şifreyi göster"/);
  assert.match(login, /Demoyu aç/);
  assert.match(login, /CONVECTA 435/);
  assert.doesNotMatch(login, /auth-gallery-(?:controls|button)/);
  assert.doesNotMatch(login, /aria-label="(?:Önceki makine|Sonraki makine|Otomatik görsel geçişini [^"]+)"/);
  assert.equal(
    (login.match(/class="auth-gallery-image(?: is-active)?"/g) ?? []).length,
    3,
  );
  assert.equal(
    (login.match(/class="auth-gallery-image is-active"/g) ?? []).length,
    1,
  );
  console.log("PASS login form, password toggle, demo, three catalog slides");

  const pages = [
    ["Dashboard", undefined, "Genel bakış"],
    ["Fleet", undefined, '<table class="responsive-table"'],
    ["Events", undefined, '<table class="responsive-table"'],
    ["Dealer", undefined, '<table class="responsive-table"'],
    ["Service", undefined, '<table class="responsive-table"'],
    [
      "MachineDetail",
      { machineId: state.machines[0].id },
      state.machines[0].serial,
    ],
    ["EventDetail", { eventId: state.events[0].id }, "Olay"],
    ["RequestForm", { kind: "Garanti talebi" }, "Garanti"],
    [
      "RequestDetail",
      { requestId: state.requests[0].id },
      state.requests[0].id,
    ],
    ["OrderForm", {}, "İş emri"],
    ["OrderDetail", { orderId: state.orders[0].id }, state.orders[0].id],
    ["ProfileDetail", undefined, "Profil"],
  ];
  for (const [name, params, expect] of pages) {
    const html = render(name, params);
    assert.ok(html.includes(expect), name + " should include " + expect);
    assert.ok(
      html.includes('aria-current="page"') ||
        name === "ProfileDetail" ||
        name === "OrderForm" ||
        name === "RequestForm",
    );
    console.log("PASS demo " + name);
  }
  const session = {
    user: {
      id: 1,
      role: "admin",
      email: "mock@example.invalid",
      firstName: "Test",
    },
    token: "not-live",
    refreshToken: "not-live",
    expiration: null,
  };
  for (const [name, params] of [
    ["LiveDashboard", undefined],
    ["LiveFleet", undefined],
    ["LiveOperations", undefined],
    ["LiveEvents", undefined],
    ["LiveMaintenance", undefined],
    ["LiveReports", undefined],
    ["LiveCatalog", { kind: "customer" }],
    ["LiveCatalogForm", { kind: "model" }],
    ["LiveMaintenanceForm", {}],
    ["LivePassword", undefined],
    ["LiveMore", undefined],
    ["LiveDealer", undefined],
    ["LiveWorkOrders", undefined],
  ]) {
    const html = render(name, params, "live", session);
    assert.ok(html.includes("Göbbler"));
    assert.ok(!html.includes("Ekran bulunamadı"));
    console.log("PASS live " + name);
  }
  const { OperationScene, OperationMetrics } = await server.ssrLoadModule(
    "/src/screens/LiveOperations.tsx",
  );
  const frame = {
    timestamp: 1798185600000,
    battery: 15,
    speed: 4,
    temperature: 105,
    load: 3100,
    lift: 1.5,
    direction: "F",
  };
  const machine = {
    id: 42,
    lowBatteryPercent: 20,
    maxMotorTemperatureC: 100,
    ratedCapacityKg: 3000,
  };
  const movement = renderToStaticMarkup(
    el(OperationScene, { frame, allow: true }),
  );
  assert.match(movement, /data-motion="forward"/);
  assert.match(movement, /GPS konumu değildir/);
  assert.match(
    renderToStaticMarkup(el(OperationScene, { frame, allow: false })),
    /data-motion="stopped"/,
  );
  const measurements = renderToStaticMarkup(
    el(OperationMetrics, { frame, machine, historical: false }),
  );
  assert.match(measurements, /15%/);
  assert.match(measurements, /105 °C/);
  assert.equal((measurements.match(/ops-metric-alert/g) ?? []).length, 3);
  assert.doesNotMatch(
    renderToStaticMarkup(
      el(OperationMetrics, { frame, machine, historical: true }),
    ),
    /ops-metric-alert/,
  );
  const customerOps = render("LiveOperations", undefined, "live", {
    ...session,
    user: { ...session.user, role: "customer" },
  });
  assert.match(customerOps, /Canlı operasyon/);
  assert.doesNotMatch(customerOps, /yetkiniz bulunmuyor/);
  console.log(
    "PASS operations route, motion, service thresholds, history and customer access",
  );
  const restricted = render("LiveCatalog", { kind: "user" }, "live", {
    ...session,
    user: { ...session.user, role: "customer" },
  });
  assert.match(restricted, /yetkiniz bulunmuyor/);
  assert.doesNotMatch(restricted, /Kullanıcılar<\/span>/);
  console.log(
    "PASS role guard + login + all rendered routes; no HTTP requests",
  );
} finally {
  await server.close();
}
