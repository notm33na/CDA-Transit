# 🚌 CDA Transit Setup Guide (Windows)

Follow these steps to get the CDA Transit dashboard and AI Trip Planner running locally on your Windows machine.

---

## 1. Prerequisites
- **Node.js** (v18+)
- **Python** (3.10+)
- **Git**

---

## 2. Backend Setup

1. Open a terminal in the `backend/` folder:
   ```powershell
   cd backend
   ```
2. Create a virtual environment:
   ```powershell
   python -m venv venv
   ```
3. Activate the virtual environment:
   ```powershell
   .\venv\Scripts\activate
   ```
4. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
5. Configure Environment Variables:
   - Duplicate `.env.example` and rename it to `.env`.
   - Get your **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/api-keys).
   - Open `.env` and paste your key:
     ```env
     GOOGLE_API_KEY=your_actual_key_here
     ```

---

## 3. Frontend Setup

1. Open a new terminal in the project root:
   ```powershell
   cd CDA-Transit
   ```
2. Install dependencies (using pnpm, npm, or yarn):
   ```powershell
   pnpm install
   ```

---

## 4. Running the Application

### Start the Backend
In your backend terminal (with `venv` active):
```powershell
python main.py
```
*The server will run on `http://127.0.0.1:8000`*

### Start the Frontend
In your root terminal:
```powershell
pnpm dev
```
*The dashboard will be available at `http://localhost:5173` (or similar)*

---

## 🛠 Troubleshooting
- **API Key Errors**: Ensure your `.env` file is inside the `backend/` directory and contains no spaces around the `=`.
- **Module Not Found**: Ensure your Python `venv` is activated before running the backend.
- **Port Conflicts**: If port 8000 is taken, the backend will show an error. Close existing Python processes via Task Manager.
