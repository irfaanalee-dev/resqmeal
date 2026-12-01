
"use client";

import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

export default function useRealtimeUpdates(
  channelName,
  tables,
  refreshData
) {
  const refreshRef = useRef(refreshData);
  const tableKey = tables.join(",");

  useEffect(() => {
    refreshRef.current = refreshData;
  }, [refreshData]);

  useEffect(() => {
    let channel = supabase.channel(channelName);
    let timeout;
    let fetching = false;
    let pending = false;
    let active = true;

    async function refresh() {
      if (!active) return;

      if (fetching) {
        pending = true;
        return;
      }

      fetching = true;

      try {
        await refreshRef.current();
      } catch (error) {
        console.error(channelName, error);
      } finally {
        fetching = false;

        if (pending && active) {
          pending = false;
          scheduleRefresh();
        }
      }
    }

    function scheduleRefresh() {
      if (!active) return;

      clearTimeout(timeout);

      timeout = setTimeout(() => {
        refresh();
      }, 500);
    }

    tableKey.split(",").forEach((table) => {
      channel = channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: table,
        },
        scheduleRefresh
      );
    });

    channel.subscribe((status) => {
      console.log(channelName, status);

      if (status === "SUBSCRIBED") {
        scheduleRefresh();
      }
    });

    // Fallback for missed Realtime updates
    const interval = setInterval(() => {
      refresh();
    }, 5000);

    return () => {
      active = false;
      clearTimeout(timeout);
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [channelName, tableKey]);
}
