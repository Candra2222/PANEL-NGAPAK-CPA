"use client";

import { createContext } from "react";

export const MonitorCtx = createContext({
  currency: "USD",
  setCurrency: () => {},
  idrRate: 16000,
  setIdrRate: () => {},
  network: "all",
  setNetwork: () => {},
  view: "realtime",
  setView: () => {},
  overview: null,
  refreshOverview: () => {},
  range: "today",
  setRange: () => {},
  reportFrom: null,
  setReportFrom: () => {},
  reportTo: null,
  setReportTo: () => {},
});
