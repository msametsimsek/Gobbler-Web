import type { RequestKind } from "../domain/model";
import type { NavigatorScreenParams } from "./router";
export type TabsParamList = {
  Dashboard: undefined;
  Fleet: undefined;
  Events: undefined;
  Dealer: undefined;
  Service: undefined;
  Profile: undefined;
};
export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabsParamList> | undefined;
  MachineDetail: { machineId: string };
  EventDetail: { eventId: string };
  RequestDetail: { requestId: string };
  RequestForm: { kind?: RequestKind } | undefined;
  OrderForm:
    | { machineId?: string; title?: string; eventId?: string }
    | undefined;
  OrderDetail: { orderId: string };
  ProfileDetail: undefined;
};
