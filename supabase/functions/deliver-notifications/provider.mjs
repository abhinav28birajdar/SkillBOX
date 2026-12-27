export function payload(job) {
  return job.ticket ? { ids: [job.ticket] } : {
    to: job.token,
    title: "SkillBOX",
    body: "There is an update in your inbox.",
    channelId: "updates",
    data: { event: job.event },
    ttl: 3600,
  };
}
export function classify(ticket, status, response) {
  if (status === 429) return ["retry", ""];
  if (status >= 500 || status === 0) return [ticket ? "retry" : "unknown", ""];
  if (status !== 200) return ["failed", ""];
  const result = ticket ? response?.data?.[ticket] : response?.data;
  if (!result) return [ticket ? "retry" : "unknown", ""];
  if (result.status === "ok") {
    if (ticket) return ["delivered", ""];
    return typeof result.id === "string" && result.id
      ? ["ticket", result.id]
      : ["unknown", ""];
  }
  const issue = result.details?.error;
  if (issue === "DeviceNotRegistered") return ["invalid", ""];
  if (issue === "MessageRateExceeded" && !ticket) return ["retry", ""];
  return ["failed", ""];
}
