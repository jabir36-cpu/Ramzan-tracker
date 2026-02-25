# ☽ Ramzan Expense Tracker — 1447 AH (2026)

A full-featured personal finance tracker built specifically for Ramzan 2026, with real-time analytics and spending insights.

**[Live Demo →](https://your-app.vercel.app)**
** https://ramzan-tracker-ten.vercel.app/ **

---

## 📊 Built as a Data Analytics Portfolio Project

This app was built to demonstrate a complete data pipeline:
**Collection → Storage → Analysis → Visualization**

Real personal expense data was collected daily across 30 days of Ramzan, then analyzed using auto-generated insights and 7 interactive charts.

---

## Features

### Core Tracking
- Multi-user login with persistent data per user
- Log expenses by Ramzan day, time (Sehri/Iftar/General), category, amount and notes
- Plan future expenses (all 30 days available)
- Inline editing — click any amount or note to edit directly
- Gift marking for Eid purchases

### Analytics & Insights
- **7 auto-generated insights** — week-over-week comparison, category dominance, Sehri vs Iftar ratio, charity %, Eid projection, biggest spending day, gift summary
- **4 detailed analytical charts** (collapsible):
  - Budget vs Actual by category (horizontal bar with custom tooltip)
  - Spending heatmap by day of week × week of Ramzan
  - Category trend over time (multi-line)
  - Cumulative spend vs budget ceiling (area chart)

### Visualizations
- Daily spending stacked bar (Sehri / Iftar / Other)
- Category donut chart
- Spending trend with 3-day moving average
- Budget ring gauge with % used

### Export & Settings
- CSV download (open directly in Excel or Google Sheets)
- Formatted plain text summary (copy to WhatsApp/Notes)
- Data info panel showing storage usage
- Reset options (per user or full reset)

### UI/UX
- Dark / Light mode toggle
- Currency converter (INR, USD, AED, SAR, GBP)
- Search and filter expenses
- Smooth animations throughout
- Mobile responsive
- Dua of the Day (rotates daily, Days 1–30)
- Laylatul Qadr alerts for last 10 nights

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 |
| Charts | Recharts |
| Build tool | Vite |
| Deployment | Vercel |
| Storage | localStorage (persistent across sessions) |
| Styling | Inline styles + CSS keyframes |

---

## Getting Started

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/ramzan-tracker.git
cd ramzan-tracker

# Install dependencies
npm install

# Run locally
npm run dev

# Build for production
npm run build
```

---

## Deploy to Vercel

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project
3. Import your GitHub repo
4. Click Deploy — done ✅

---

## Data Analytics Methodology

### Insights Engine
The `generateInsights()` function runs 7 analytical checks on every render:
- **Week-over-week change** — detects spending acceleration/deceleration
- **Category dominance** — flags if any category exceeds 60% of total
- **Sehri/Iftar ratio** — measures meal cost balance
- **Charity percentage** — tracks giving as % of total spend
- **Eid projection** — linear extrapolation to 30-day total
- **Peak day detection** — identifies highest single spending day
- **Gift analysis** — summarizes Eid preparation spending

### Chart Design Rationale
Each chart was chosen for analytical purpose, not decoration:
- **Stacked bar** — composition over time (what makes up each day)
- **Donut** — part-to-whole relationships (category share)
- **Trend + moving average** — smooths noise, reveals direction
- **Budget vs actual** — variance analysis (core analytics concept)
- **Heatmap** — two-dimensional pattern detection (day × week)
- **Category trend** — multi-series time series comparison
- **Cumulative area** — running total vs target (classic KPI chart)

---

## Author

Built during Ramzan 2026 as a personal data collection and analytics project.

*Ramzan Mubarak ✦ رَمَضَان كَرِيم*
