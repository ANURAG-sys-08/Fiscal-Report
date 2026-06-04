# 🎨 FiscalReport Frontend

The FiscalReport Frontend is a modern React application that powers the user experience for the Financial Research Copilot.

Built with **React**, **TypeScript**, and **Tailwind CSS**, the interface enables users to upload corporate filings, analyze financial metrics, compare companies, and interact with an AI-powered research assistant.

---

# ✨ Features

## 📤 Document Upload Portal

* Drag-and-drop PDF uploads
* Multi-file ingestion support
* Upload progress indicators
* Metadata tagging during ingestion

---

## 💬 AI Research Copilot

Ask questions about:

* 10-K filings
* 10-Q reports
* Earnings call transcripts
* Investor presentations

Features:

* Real-time chat interface
* Inline source citations
* Referenced document snippets
* Financial context retrieval

---

## ⚔️ Company Comparison Workspace

Compare multiple companies side-by-side:

* Revenue growth
* Profitability
* Cash flow trends
* Earnings performance

Designed to provide balanced retrieval and unbiased analysis.

---

## 📈 Financial Analytics Dashboard

Interactive visualizations for:

* Revenue
* Operating Income
* Net Income
* EPS
* Operating Cash Flow

Powered by responsive charts and dynamic filtering.

---

## 🎨 Modern UI/UX

* Dark theme optimized for analysts and developers
* Fully responsive design
* Clean dashboard layout
* Interactive data visualizations
* Accessible component architecture

---

# 🛠️ Technology Stack

| Category         | Technology        |
| ---------------- | ----------------- |
| Framework        | React             |
| Language         | TypeScript        |
| Styling          | Tailwind CSS      |
| Charts           | Recharts          |
| Icons            | Lucide React      |
| State Management | React Context API |
| Build Tool       | Vite              |

---

# 📂 Project Structure

```text
src/
├── components/
├── pages/
├── context/
├── hooks/
├── services/
├── utils/
├── types/
├── assets/
└── App.tsx
```

---

# 🚀 Getting Started

## Prerequisites

* Node.js 18+
* npm or yarn

---

## Installation

```bash
git clone <repository-url>
cd frontend
npm install
```

---

## Environment Variables

Create a `.env` file if required:

```env
VITE_API_URL=http://localhost:8000
```

---

## Start Development Server

```bash
npm run dev
```

Application will be available at:

```text
http://localhost:5173
```

---

## Build for Production

```bash
npm run build
```

Production build output:

```text
dist/
```

---

## Preview Production Build

```bash
npm run preview
```

---

# 🔗 Backend Integration

The frontend communicates with the FiscalReport API to:

* Upload and process documents
* Query the RAG pipeline
* Retrieve financial metrics
* Generate AI-powered responses
* Fetch company comparison data

Default API endpoint:

```text
http://localhost:8000
```

---

# 🌟 Future Enhancements

* Authentication & user accounts
* Saved research sessions
* Real-time streaming responses
* Advanced filtering
* Collaborative workspaces
* Report export capabilities
* Mobile-first experience

---

# 📄 License

This project is part of the FiscalReport platform and is intended for educational, research, and portfolio purposes.

---

# 👨‍💻 Built With

* React
* TypeScript
* Tailwind CSS
* Recharts
* Vite

Designed to provide a professional AI-powered financial research experience.
