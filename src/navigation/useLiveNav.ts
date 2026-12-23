import { useNavigation } from "./router";
import type { LiveRootParamList } from "./liveTypes";
export const useLiveNav = () => useNavigation<LiveRootParamList>();
