# Chronoscope: The Temporal Truth Engine

## 🚀 Project Description: What We Built
*For Judges & The Community*

**Chronoscope is not just a history app; it is an empathy engine for the fourth dimension.**

We live in an era of information fragmentation, where truth is often subjective and history feels like distant fiction. We built **Chronoscope** to shatter the glass wall between "now" and "then," and between "us" and "them." 

It is a multi-modal React application powered by Google Gemini that transforms how we consume knowledge in four distinct ways:

1.  **Living History (Talk to the Past):** We moved beyond static text. Users don't just read about the French Revolution; they converse with a peasant starving in the streets or a conflicted general. We added a **"Butterfly Effect" engine** that lets users make pivotal historical choices and simulates the long-term ripple effects over centuries. We also generate **POV imagery**, letting users literally see through historical eyes.
2.  **Epistemological Deconstruction (Truth Prism):** To combat modern misinformation, we built a system that doesn't just fact-check; it *dissects*. It takes a news article, identifies the root biases (Fear, Profit, Tradition), and visualizes the distance between "Narrative" and "Objective Reality."
3.  **The Chrono-Bridge (Time-Cross):** We asked, "What would a Spartan think of a modern drone?" This feature creates a cognitive clash, forcing users to view their own modern world through ancient moral codes, exposing the relativity of our own values.
4.  **Anthropological Empathy:** By analyzing events through deep-culture lenses (e.g., Japanese *Wa* or Ancient Egyptian *Ma'at*), we teach users to understand the *why* behind cultural reactions, not just the *what*.

We enhanced this with **Voice-to-Text** and **Text-to-Speech**, making the experience accessible and visceral—literally hearing the voices of the past and the present.

---

## ✨ Key Features

*   **Temporal Communion:** Chat with AI personas locked in specific time periods (who believe modern tech is magic/madness).
*   **Visual Cortex Rendering:** Generate photorealistic POV images of historical moments on demand.
*   **The Truth Prism:** A statistical visualization of bias, dissecting news into "Objective Core" vs. "Narrative Spin."
*   **Chrono-Debates:** Challenge historical figures to debates where they defend obsolete logic with absolute conviction.
*   **Immersive Simulation:** "What If" scenarios that calculate historical divergence paths.
*   **Full Media Support:** Analyze text, uploaded images, or live camera feeds.
*   **Accessibility:** Full Voice Input and Text-to-Speech (TTS) for all generated responses.

---

## 🛠️ Local Installation & Setup

Follow these steps to get the engine running on your local machine.

### Prerequisites
1.  **Node.js**: Ensure you have Node (v18+) installed. [Download Here](https://nodejs.org/).
2.  **Gemini API Key**: You need a free API key from Google AI Studio. [Get it here](https://aistudio.google.com/).

### Step-by-Step Guide

1.  **Unzip the Project**
    Extract the downloaded zip file to a folder on your computer (e.g., `chronoscope-main`).

2.  **Open Terminal**
    Navigate to the folder in your terminal/command prompt:
    ```bash
    cd path/to/chronoscope-main
    ```

3.  **Install Dependencies**
    Install the necessary libraries (React, Leaflet, Google GenAI SDK, etc.):
    ```bash
    npm install
    ```
    *(Note: If you see peer dependency warnings, you can usually ignore them or use `npm install --legacy-peer-deps`)*

4.  **Configure API Key**
    *   Create a file named `.env` in the root folder.
    *   Paste your API key inside using this exact format:
    ```env
    REACT_APP_API_KEY=AIzaSy...YourKeyHere...
    ```
    *(Note: If you are using a different build tool like Vite, name it `VITE_API_KEY` and update `services/geminiService.ts` to use `import.meta.env.VITE_API_KEY`)*.

5.  **Start the Engine**
    Run the development server:
    ```bash
    npm start
    ```
    Your browser should automatically open to `http://localhost:3000`.

---

## ☁️ How to Host (Deployment)

To share Chronoscope with the world, the easiest method is using **Vercel** or **Netlify**.

### Option A: Deploy with Vercel (Recommended)

1.  **Push to GitHub:**
    *   Initialize a git repo in your project folder: `git init`
    *   Add files: `git add .`
    *   Commit: `git commit -m "Initial commit"`
    *   Create a repository on GitHub and push your code there.

2.  **Connect to Vercel:**
    *   Go to [Vercel.com](https://vercel.com) and sign up/login.
    *   Click "Add New Project" and select your GitHub repository.

3.  **Configure Environment Variables (Crucial Step):**
    *   In the Vercel deployment screen, find the **"Environment Variables"** section.
    *   Key: `REACT_APP_API_KEY`
    *   Value: `Your_Actual_Google_Gemini_Key`

4.  **Deploy:**
    *   Click **Deploy**. Vercel will build your site and give you a live URL (e.g., `chronoscope.vercel.app`).

### Option B: Deploy with Netlify

1.  Drag and drop your project folder onto Netlify (for static builds) OR connect your GitHub repo similarly to Vercel.
2.  Go to **Site Settings > Build & Deploy > Environment**.
3.  Add your Variable: `REACT_APP_API_KEY`.
4.  Trigger a new deploy.

---

## 🏗️ Built With
*   **Frontend:** React, TypeScript, Tailwind CSS
*   **AI:** Google Gemini API (`gemini-2.5-flash` for reasoning, `gemini-2.5-flash-image` for vision generation)
*   **Mapping:** Leaflet & React-Leaflet
*   **Visualization:** Recharts
*   **Icons:** Lucide React

---

*Note: This project requires a working webcam and microphone permissions for full functionality (Live Camera analysis and Voice interactions).*
