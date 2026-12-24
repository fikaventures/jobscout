import type { Job } from "./index";

interface SampleJob {
  id: number;
  organization: string | null;
  title: string;
  locations: { label: string }[];
  remote: boolean;
  url: string;
}

export async function preview(matchesFilters: (job: Job) => boolean): Promise<void> {
  const url = new URL("https://api.thejobsapi.com/v1/demo/jobs?limit=100");
  const seen = new Set<number>();
  const matches: Job[] = [];

  while (true) {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Sample jobs request failed: HTTP ${response.status}`);
    const page = await response.json() as {
      jobs: SampleJob[];
      sample: { size: number };
      next_cursor: string | null;
    };
    const before = seen.size;
    for (const row of page.jobs) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      const locations = row.locations.map((place) => place.label);
      if (row.remote) locations.unshift("Remote");
      const job = {
        id: String(row.id),
        title: row.title,
        company: row.organization || "Unknown employer",
        location: locations.join(", "),
        url: row.url,
      };
      if (matchesFilters(job)) matches.push(job);
    }
    if (!page.next_cursor || seen.size >= page.sample.size) break;
    if (before === seen.size) throw new Error("Sample jobs page returned no new results");
    url.searchParams.set("cursor", page.next_cursor);
  }

  console.log(`${matches.length} of ${seen.size} US sample jobs matched your filters.`);
  if (matches.length) {
    console.table(matches.slice(0, 10).map(({ title, company, location }) => ({ title, company, location })));
  }
}
