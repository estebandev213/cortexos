import { cache } from "react";
import { getDashboardData as fetchDashboardData } from "@/server/actions/dashboard";

export const getDashboardData = cache(fetchDashboardData);

export type {
  RoadmapWithStats,
  ReviewQueueItem,
  DashboardStats,
  DashboardData,
} from "@/server/actions/dashboard";
