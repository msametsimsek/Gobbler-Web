import type { NavigatorScreenParams } from "./router";
import type { RootStackParamList } from "./types";
import type { FleetFilter, EventFilter } from "../domain/fleetReports";
export type CatalogKind = "customer" | "model" | "device" | "user";
export type LiveTabsParamList = {
  LiveDashboard: undefined;
  LiveFleet: { filter: FleetFilter; filterAt: number } | undefined;
  LiveEvents: { filter: EventFilter; filterAt: number } | undefined;
  LiveMaintenance: { showMaintenanceAt?: number } | undefined;
  LiveDealer: undefined;
};
export type LiveRootParamList = {
  LiveTabs: NavigatorScreenParams<LiveTabsParamList> | undefined;
  LiveMachine: { id: number };
  LiveReports: undefined;
  LiveEvent: { id: number };
  LiveMaintenanceDetail: { id: number };
  LiveMaintenanceForm: { forkliftId?: number } | undefined;
  LiveCatalog: { kind: CatalogKind };
  LiveCatalogForm: { kind: CatalogKind | "forklift" };
  LivePassword: undefined;
  LiveMore: undefined;
} & Pick<
  RootStackParamList,
  "RequestForm" | "RequestDetail" | "OrderForm" | "OrderDetail"
>;
