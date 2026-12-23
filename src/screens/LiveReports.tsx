import { useState } from "react";
import { ActivityIndicator, View } from "../web/layout";
import { ChevronRight, RefreshCw, Share2, Users } from "lucide-react";
import type { NativeStackScreenProps } from "../navigation/router";
import { useLive } from "../store/LiveProvider";
import { useLiveQuery } from "../services/api/useLiveQuery";
import {
  getGobblerCustomerGetList,
  getGobblerDashboardGetSummary,
} from "../services/generated/gobbler";
import type { LiveRootParamList } from "../navigation/liveTypes";
import {
  buildReportText,
  reportDate,
  reportParams,
  reportRanges,
  validCount,
  validId,
  type ReportRange,
} from "../domain/fleetReports";
import {
  EventBreakdownCard,
  TopMachinesCard,
} from "../components/FleetReportCards";
import {
  Button,
  Card,
  Chips,
  Empty,
  Header,
  IconTile,
  Message,
  Pill,
  Screen,
  SearchBox,
  Section,
  T,
  shared,
} from "../components/ui";
import { C } from "../theme";

type Props = NativeStackScreenProps<LiveRootParamList, "LiveReports">;
type SelectedCustomer = { id: number; name: string };

export function LiveReports({ navigation }: Props) {
  const { session } = useLive();
  const canChooseCustomer =
    session?.user.role === "admin" || session?.user.role === "staff";
  const [range, setRange] = useState<ReportRange>("7 gün");
  const [anchor, setAnchor] = useState(() => Date.now());
  const [customer, setCustomer] = useState<SelectedCustomer | null>(null);
  const [choose, setChoose] = useState(false);
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [shareError, setShareError] = useState("");
  const [sharing, setSharing] = useState(false);
  const effectiveCustomer = canChooseCustomer
    ? customer?.id
    : (session?.user.customerId ?? undefined);
  const scope = canChooseCustomer
    ? (customer?.name ?? "Oturumun yetkili olduğu filo")
    : session?.user.customerName || "Müşteri oturumu";
  const params = reportParams(range, anchor, effectiveCustomer);
  const report = useLiveQuery(
    "report-" + session?.user.id + "-" + JSON.stringify(params),
    (signal) => getGobblerDashboardGetSummary(params, { signal }),
    { enabled: !!session, live: false },
  );
  const customers = useLiveQuery(
    "report-customers-" + session?.user.id + "-" + page + "-" + search,
    (signal) =>
      getGobblerCustomerGetList(
        {
          "PageRequest.Page": page,
          "PageRequest.PageSize": 20,
          ...(search ? { SearchKey: search } : {}),
        },
        { signal },
      ),
    { enabled: canChooseCustomer && choose, live: false },
  );
  const applyCustomer = (value: SelectedCustomer | null) => {
    setCustomer(value);
    setChoose(false);
    setShareError("");
  };
  const moveRange = (value: ReportRange) => {
    setRange(value);
    setAnchor(Date.now());
    setShareError("");
  };
  const share = async () => {
    if (
      !report.data ||
      report.error ||
      report.receivedAt === undefined ||
      sharing
    )
      return;
    const text = buildReportText(report.data, params, scope, report.receivedAt);
    setShareError("");
    setSharing(true);
    try {
      if (navigator.share && navigator.canShare?.({ text })) {
        await navigator.share({ text, title: "Göbbler olay analizi" });
      } else {
        const url = URL.createObjectURL(
          new Blob([text], { type: "text/plain;charset=utf-8" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = "gobbler-olay-analizi.txt";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      setShareError("Rapor paylaşım penceresi açılamadı.");
    } finally {
      setSharing(false);
    }
  };
  return (
    <Screen onRefresh={report.refresh} refreshing={report.refreshing}>
      <Header
        title="Raporlar"
        subtitle="Olay analizi"
        onBack={navigation.goBack}
        action={<Pill label="Servis verisi" tone="blue" />}
      />
      <Card>
        <Section title="Rapor kapsamı" />
        <View style={shared.row}>
          <IconTile icon={Users} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <T variant="caption">Müşteri</T>
            <T variant="h3">{scope}</T>
          </View>
          {canChooseCustomer ? (
            <Button
              label={choose ? "Kapat" : "Seç"}
              kind="outline"
              onPress={() => setChoose(!choose)}
            />
          ) : null}
        </View>
        {canChooseCustomer && choose ? (
          <View style={{ gap: 9 }}>
            <Button
              label="Tüm yetkili filo"
              kind="outline"
              onPress={() => applyCustomer(null)}
            />
            <View style={shared.row}>
              <View style={{ flex: 1 }}>
                <SearchBox
                  value={term}
                  onChange={setTerm}
                  onSubmit={() => {
                    setPage(0);
                    setSearch(term.trim());
                  }}
                  placeholder="Müşteri ara"
                />
              </View>
              <Button
                label="Ara"
                kind="outline"
                onPress={() => {
                  setPage(0);
                  setSearch(term.trim());
                }}
              />
            </View>
            {customers.error ? (
              <>
                <Message tone="red" text={customers.error} />
                <Button
                  label="Tekrar dene"
                  kind="outline"
                  onPress={customers.refresh}
                />
              </>
            ) : null}
            {customers.busy && !customers.data ? (
              <ActivityIndicator color={C.blue} />
            ) : null}
            {Array.isArray(customers.data?.items) ? (
              customers.data.items.length ? (
                customers.data.items.map((item, index) => (
                  <Card
                    key={(item.id ?? "customer") + ":" + index}
                    onPress={
                      validId(item.id)
                        ? () =>
                            applyCustomer({
                              id: item.id!,
                              name: item.name || "Müşteri #" + item.id,
                            })
                        : undefined
                    }
                    style={{ padding: 10 }}
                  >
                    <View style={shared.between}>
                      <View style={{ flex: 1 }}>
                        <T variant="small">
                          {item.name || "Müşteri #" + item.id}
                        </T>
                        {validCount(item.forkliftCount) ? (
                          <T variant="caption">{item.forkliftCount} makine</T>
                        ) : null}
                      </View>
                      {item.id === customer?.id ? (
                        <Pill tone="green" label="Seçili" />
                      ) : validId(item.id) ? (
                        <ChevronRight color={C.soft} size={16} />
                      ) : null}
                    </View>
                  </Card>
                ))
              ) : (
                <Empty text="Müşteri bulunamadı." />
              )
            ) : customers.data ? (
              <Message tone="red" text="Servis müşteri listesi döndürmedi." />
            ) : null}
            {page > 0 || customers.data?.hasNext ? (
              <View style={shared.between}>
                <Button
                  label="Önceki"
                  kind="outline"
                  disabled={page === 0 || customers.busy}
                  onPress={() => setPage(Math.max(0, page - 1))}
                />
                <T variant="caption">
                  Sayfa {(customers.data?.index ?? page) + 1}
                </T>
                <Button
                  label="Sonraki"
                  kind="outline"
                  disabled={!customers.data?.hasNext || customers.busy}
                  onPress={() => setPage((customers.data?.index ?? page) + 1)}
                />
              </View>
            ) : null}
          </View>
        ) : null}
        <View style={shared.hairline} />
        <Section title="Tarih aralığı" />
        <Chips items={reportRanges} value={range} onChange={moveRange} />
        <T variant="small">
          {reportDate(params.StartDate)} – {reportDate(params.EndDate)}
        </T>
        <Button
          label="Aralığı şimdiye taşı"
          kind="outline"
          icon={RefreshCw}
          onPress={() => moveRange(range)}
        />
      </Card>
      {report.error ? <Message text={report.error} tone="red" /> : null}
      {report.error ? (
        <Button label="Tekrar dene" kind="outline" onPress={report.refresh} />
      ) : null}
      {report.busy && !report.data ? (
        <ActivityIndicator color={C.blue} style={{ padding: 12 }} />
      ) : null}
      {report.data ? (
        <>
          <Card style={{ gap: 7 }}>
            <T variant="caption">Servisin bildirdiği rapor aralığı</T>
            <T variant="small">
              {reportDate(report.data.startDate)} –{" "}
              {reportDate(report.data.endDate)}
            </T>
            {report.receivedAt !== undefined ? (
              <T variant="caption">
                Servisten alınma:{" "}
                {reportDate(new Date(report.receivedAt).toISOString())}
              </T>
            ) : null}
            {report.error ? (
              <Message
                tone="amber"
                text="Son alınan rapor gösteriliyor. Güncel veri için yeniden deneyin."
              />
            ) : null}
            <Button
              label="Raporu paylaş"
              icon={Share2}
              busy={sharing}
              disabled={
                !!report.error || report.busy || report.receivedAt === undefined
              }
              onPress={() => void share()}
            />
            {shareError ? <Message tone="red" text={shareError} /> : null}
            <T variant="caption">
              Metin raporu · cihazın paylaşım menüsü · test kayıtları
              içerebilir.
            </T>
          </Card>
          <EventBreakdownCard summary={report.data} />
          <TopMachinesCard
            summary={report.data}
            onMachine={(id) => navigation.navigate("LiveMachine", { id })}
          />
        </>
      ) : null}
    </Screen>
  );
}
