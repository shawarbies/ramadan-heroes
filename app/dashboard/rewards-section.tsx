
"use client";

import { useEffect, useState, useTransition } from "react";
import {
  getParentRewardRedemptions,
  reviewRewardRequest,
} from "./actions";

type RewardRequest = {
  redemption_id: string;
  child_id: string;
  child_name: string;
  child_username: string;
  reward_key: string;
  reward_name_en: string;
  reward_name_ar: string;
  reward_icon: string;
  stars_cost: number;
  status: "pending" | "approved" | "declined";
  requested_at: string;
  reviewed_at: string | null;
  parent_message: string | null;
};

type Props = {
  language: "en" | "ar";
};

export default function RewardsSection({ language }: Props) {
  const ar = language === "ar";

  const [requests, setRequests] = useState<RewardRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [declineId, setDeclineId] = useState<string | null>(null);
  const [parentMessage, setParentMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  async function loadRequests() {
    setLoading(true);
    setError("");

    const result = await getParentRewardRedemptions();

    if (result.success) {
      setRequests(result.requests as RewardRequest[]);
    } else {
      setError(result.message);
    }

    setLoading(false);
  }

  useEffect(() => {
    void loadRequests();
  }, []);

  function review(
    id: string,
    decision: "approved" | "declined",
    note?: string
  ) {
    setError("");
    setMessage("");

    startTransition(async () => {
      const result = await reviewRewardRequest(id, decision, note);

      if (!result.success) {
        setError(result.message);
        return;
      }

      setMessage(
        decision === "approved"
          ? ar
            ? "تمت الموافقة على الطلب بنجاح."
            : "Reward request approved successfully."
          : ar
            ? "تم رفض الطلب وإعادة النجوم للطفل."
            : "Request declined and stars released."
      );

      setDeclineId(null);
      setParentMessage("");
      await loadRequests();
    });
  }

  const pending = requests.filter((r) => r.status === "pending");
  const history = requests.filter((r) => r.status !== "pending");

  const rewardName = (r: RewardRequest) =>
    ar ? r.reward_name_ar : r.reward_name_en;

  const date = (value: string) =>
    new Date(value).toLocaleDateString(ar ? "ar-EG" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <section className="card" dir={ar ? "rtl" : "ltr"}>
      <small>{ar ? "المكافآت" : "REWARDS MANAGEMENT"}</small>

      <h2>🎁 {ar ? "طلبات المكافآت" : "Reward Requests"}</h2>

      <p>
        {ar
          ? "راجع طلبات أطفالك ووافق عليها أو ارفضها."
          : "Review your children's reward requests and approve or decline them."}
      </p>

      {error && <aside className="error">{error}</aside>}
      {message && <aside>{message}</aside>}

      {loading ? (
        <p>{ar ? "جارٍ تحميل الطلبات..." : "Loading requests..."}</p>
      ) : (
        <>
          <h3>
            ⏳ {ar ? "طلبات تنتظر موافقتك" : "Pending Requests"} ({pending.length})
          </h3>

          {pending.length === 0 && (
            <p className="tiny">
              {ar ? "لا توجد طلبات معلقة حالياً." : "No pending requests."}
            </p>
          )}

          <div className="members">
            {pending.map((r) => (
              <article key={r.redemption_id}>
                <div style={{ fontSize: 28 }}>{r.reward_icon}</div>

                <strong>{r.child_name}</strong>
                <small dir="ltr">@{r.child_username}</small>

                <p>{rewardName(r)}</p>

                <strong>⭐ {r.stars_cost.toLocaleString(ar ? "ar-EG" : "en-US")}</strong>

                <small>
                  {ar ? "تاريخ الطلب: " : "Requested: "}
                  {date(r.requested_at)}
                </small>

                {declineId === r.redemption_id ? (
                  <div style={{ width: "100%" }}>
                    <label>
                      {ar
                        ? "رسالة للطفل (اختياري)"
                        : "Message to child (optional)"}
                      <textarea
                        value={parentMessage}
                        onChange={(e) => setParentMessage(e.target.value)}
                        maxLength={500}
                        rows={3}
                        placeholder={
                          ar
                            ? "اكتب رسالة تشجيعية..."
                            : "Write an encouraging message..."
                        }
                      />
                    </label>

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        review(r.redemption_id, "declined", parentMessage)
                      }
                    >
                      {ar ? "تأكيد الرفض" : "Confirm Decline"}
                    </button>

                    <button
                      type="button"
                      className="secondary"
                      disabled={isPending}
                      onClick={() => {
                        setDeclineId(null);
                        setParentMessage("");
                      }}
                    >
                      {ar ? "إلغاء" : "Cancel"}
                    </button>
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => review(r.redemption_id, "approved")}
                    >
                      {ar ? "✓ موافقة" : "✓ Approve"}
                    </button>

                    <button
                      type="button"
                      className="secondary"
                      disabled={isPending}
                      onClick={() => {
                        setDeclineId(r.redemption_id);
                        setParentMessage("");
                      }}
                    >
                      {ar ? "رفض" : "Decline"}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>

          <hr />

          <h3>
            📜 {ar ? "سجل الطلبات" : "Request History"} ({history.length})
          </h3>

          {history.length === 0 ? (
            <p className="tiny">
              {ar ? "لا يوجد سجل سابق." : "No previous requests."}
            </p>
          ) : (
            <div className="members">
              {history.map((r) => (
                <article key={r.redemption_id}>
                  <div style={{ fontSize: 24 }}>{r.reward_icon}</div>
                  <strong>{r.child_name}</strong>
                  <p>{rewardName(r)}</p>
                  <strong>⭐ {r.stars_cost}</strong>

                  <small>
                    {r.status === "approved"
                      ? ar
                        ? "تمت الموافقة"
                        : "Approved"
                      : ar
                        ? "مرفوض"
                        : "Declined"}
                  </small>

                  <small>{date(r.requested_at)}</small>

                  {r.parent_message && (
                    <p className="tiny">
                      {ar ? "رسالتك: " : "Your message: "}
                      {r.parent_message}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
