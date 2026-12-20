const COUNTRY_HEADER = "cloudfront-viewer-country";

/** The visitor's country from CloudFront's header; "XX" when missing or malformed. */
export function viewerCountry(headers: Headers): string {
  const value = headers.get(COUNTRY_HEADER);
  return value && /^[A-Z]{2}$/.test(value) ? value : "XX";
}

/** One CloudWatch embedded metric log line for a page view. No IPs, agents or user ids. */
export function pageViewLog(country: string): string {
  return JSON.stringify({
    _aws: {
      Timestamp: Date.now(),
      CloudWatchMetrics: [
        {
          Namespace: "Swoli/Web",
          Dimensions: [["Country"]],
          Metrics: [{ Name: "PageViews", Unit: "Count" }],
        },
      ],
    },
    Country: country,
    PageViews: 1,
  });
}
