# Council AI

Multi-agent brainstorming & decision-support system with a Next.js frontend and Express backend.

## Project Structure

```
council-ai/
├── backend/          # Express API server
│   ├── src/
│   │   ├── agents.ts      # Agent configurations
│   │   ├── model.ts       # Model abstraction layer
│   │   ├── orchestrator.ts # Brainstorm orchestration
│   │   ├── server.ts      # Express API server
│   │   └── types.ts       # Type definitions
│   ├── package.json
│   └── tsconfig.json
├── frontend/         # Next.js web application
│   ├── app/
│   │   ├── components/    # React components
│   │   ├── api.ts         # API client
│   │   ├── page.tsx       # Main page
│   │   └── types.ts       # Type definitions
│   ├── package.json
│   └── tsconfig.json
└── README.md
```

## Setup

### Quick Start (Recommended)

1. Install all dependencies:
   ```bash
   npm run install:all
   ```

2. Set up environment variables:
   
   **Backend** (`backend/.env`):
   ```env
   MODEL_PROVIDER=ollama
   MODEL_NAME=llama3.1
   PORT=3001
   ```

   **Frontend** (`frontend/.env.local`):
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3001
   ```

3. Start both frontend and backend with a single command:
   ```bash
   npm run dev
   ```

   This will start:
   - Backend server on `http://localhost:3001`
   - Frontend app on `http://localhost:3000`

### Manual Setup (Alternative)

If you prefer to run them separately:

#### Backend

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file (see `.env.example` for reference):
   ```env
   MODEL_PROVIDER=ollama
   MODEL_NAME=llama3.1
   PORT=3001
   ```

4. Start the backend server:
   ```bash
   npm run dev
   ```

#### Frontend

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env.local` file:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3001
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

## Usage

1. Start both servers with `npm run dev` (or start them separately)
2. Open `http://localhost:3000` in your browser
3. Enter an idea in the text area and click "Submit Idea"
4. View the analysis from all agents, vote tally, and moderator summary

## Features

- **Multi-Agent Analysis**: Four specialized agents evaluate ideas from different perspectives:
  - Visionary Strategist
  - Technical Architect
  - Lean Realist
  - UX & Market Fit Designer

- **Vote Tally**: Visual representation of agent votes (Go, Caution, No, Unsure)

- **Moderator Summary**: AI-generated summary with recommendations and next actions

- **Modern UI**: Clean, responsive interface built with Next.js and Tailwind CSS

## API Endpoints

### POST `/api/brainstorm`

Analyze an idea with the council of agents.

**Request:**
```json
{
  "idea": "Your idea description here"
}
```

**Response:**
```json
{
  "idea": "Your idea description here",
  "agentOutputs": [...],
  "moderatorResponse": "...",
  "voteTally": {
    "go": 2,
    "caution": 1,
    "no": 0,
    "unsure": 1
  }
}
```

## Configuration

### Model Provider

The system supports two model providers:

1. **Ollama** (default): Local model execution
   - Set `MODEL_PROVIDER=ollama`
   - Default base URL: `http://127.0.0.1:11434/v1`
   - Make sure Ollama is running: `ollama serve`

2. **OpenAI**: Cloud-based API
   - Set `MODEL_PROVIDER=openai`
   - Set `OPENAI_API_KEY=your-key-here`
   - Default base URL: `https://api.openai.com/v1`

