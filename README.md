# StudyMate AI — v5 PDF + Bilingual Tutor

## Included in this update
- Continues from the existing StudyMate AI v4 Voice project.
- AI tutor instructions now cover students at all school stages and subjects.
- Tutor can answer in Arabic, English, or follow the language of the question.
- Voice input and read-aloud support Arabic and English (browser support varies).
- PDF text extraction in the browser, followed by AI summarization and practice-question generation.
- PDF limits: 5 MB, 20 pages, and up to 15,000 extracted characters per analysis. Scanned image-only PDFs need OCR and are not supported in this version.
- Existing dashboard, grades, study plan, progress tracking, quiz bank, focus timer, report, and backup features are retained.

## Run locally
1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env`.
3. Add your OpenAI API key to `OPENAI_API_KEY` in `.env`. Keep this file private and never upload it to GitHub.
4. Run `npm start` or double-click `start.bat` on Windows.
5. Open `http://localhost:3000`.

## Deploying
Set `OPENAI_API_KEY` and optionally `OPENAI_MODEL` in the hosting provider's environment variables. The app listens on the `PORT` supplied by the host. Do not commit `.env`.

## Important current limitations
- Student profile and progress are stored in the browser's local storage on that device; this version does not yet provide cloud accounts or cross-device sync.
- The dashboard interface is currently Arabic; the AI tutor supports Arabic and English. Full bilingual translation of every dashboard screen is a next development step.
- PDF.js is loaded from cdnjs, so PDF reading requires an internet connection.
- Scanned/image-only PDFs are not OCR'd.
- The AI tutor requires a separately configured OpenAI API key. ChatGPT subscriptions do not automatically include API credit; API usage may incur charges.
- Voice recognition and speech synthesis depend on browser support. Chrome or Edge are recommended.
- This is an MVP, not a production-ready multi-user service. Add authentication, database persistence, robust abuse protection, and privacy controls before opening it to the public.
