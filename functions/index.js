// Server side of the admin "Generator" tab, run as Firebase Cloud Functions.
// The logic lives in /server (shared with the old Netlify functions) and is copied here on deploy.
import { onRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { createBrandCaseStudy } from "./brandCaseStudy.mjs";
import { createBrandImage } from "./brandImage.mjs";

// Set once with: firebase functions:secrets:set OPENAI_API_KEY
const OPENAI_API_KEY = defineSecret("OPENAI_API_KEY");

const options = {
  region: "europe-west1",
  secrets: [OPENAI_API_KEY],
  timeoutSeconds: 300,
  memory: "512MiB",
  maxInstances: 3,
  cors: [
    "https://italus-c3a03.web.app",
    "https://italus-c3a03.firebaseapp.com",
    /^http:\/\/localhost:\d+$/,
  ],
};

function handler(run) {
  return async (req, res) => {
    if (req.method !== "POST") {
      res.set("Allow", "POST").status(405).json({ error: "Method not allowed." });
      return;
    }
    try {
      const idToken = (req.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const result = await run(req.body || {}, OPENAI_API_KEY.value(), idToken);
      res.json(result);
    } catch (error) {
      console.error(error);
      res.status(Number(error?.status) || 500).json({ error: error instanceof Error ? error.message : "Generation failed." });
    }
  };
}

export const brandCaseStudy = onRequest(options, handler(createBrandCaseStudy));
export const brandImage = onRequest(options, handler(createBrandImage));
