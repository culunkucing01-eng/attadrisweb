import { useOutletContext } from "react-router-dom";
import type { PublicContactSettings } from "../../lib/publicApi";

export interface PublicContext {
  contacts: PublicContactSettings;
}

export function usePublicContext() {
  return useOutletContext<PublicContext>();
}
