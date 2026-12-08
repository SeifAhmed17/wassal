import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "react-toastify";
import { gainedOrder, openOrderIds } from "@/lib/news";
import { myTripQuery, todayQuery } from "@/lib/queries";

/** "New order for you" when the rider's open orders gain one. */
export function RiderWatcher() {
  const { data } = useQuery(myTripQuery);
  const seen = useRef<number[] | undefined>(undefined);
  useEffect(() => {
    if (!data) return;
    const ids = openOrderIds(data);
    if (gainedOrder(seen.current, ids)) toast.info("New order for you");
    seen.current = ids;
  }, [data]);
  return null;
}

/** "An order was sent back" when the leader's sent-back count grows. */
export function LeaderWatcher() {
  const { data } = useQuery(todayQuery);
  const seen = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!data) return;
    if (seen.current !== undefined && data.sentBack > seen.current)
      toast.warning("An order was sent back");
    seen.current = data.sentBack;
  }, [data]);
  return null;
}
