"""Export public daily counts using the workflow token, never a visitor credential."""
import json
import os
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.request import Request, urlopen

QUERY = """
query($from: DateTime!, $to: DateTime!) {
  user(login: "Lucifwr233") {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}
"""


def calendar(start, end):
    variables = {"from": f"{start}T00:00:00Z", "to": f"{end}T23:59:59Z"}
    request = Request("https://api.github.com/graphql",
                      data=json.dumps({"query": QUERY, "variables": variables}).encode(),
                      headers={"Authorization": "Bearer " + os.environ["GH_TOKEN"],
                               "Content-Type": "application/json"})
    with urlopen(request, timeout=25) as response:
        result = json.load(response)
    if result.get("errors"):
        raise RuntimeError(result["errors"])
    weeks = result["data"]["user"]["contributionsCollection"]["contributionCalendar"]["weeks"]
    days = {d["date"]: d["contributionCount"] for w in weeks for d in w["contributionDays"]}
    for offset in range((end - start).days + 1):
        day = (start + timedelta(days=offset)).isoformat()
        if days[day]:
            yield day, days[day]


if __name__ == "__main__":
    today = datetime.now(timezone.utc).date()
    counts = {}
    for year in range(2021, today.year + 1):
        counts.update(calendar(date(year, 1, 1), min(today, date(year, 12, 31))))
    if not counts:
        raise RuntimeError("Empty contribution history")
    Path("activity.json").write_text(json.dumps({"through": today.isoformat(), "counts": counts}))
