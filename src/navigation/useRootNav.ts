import { useNavigation } from "./router";
import type { RootStackParamList } from "./types";
export const useRootNav = () => useNavigation<RootStackParamList>();
