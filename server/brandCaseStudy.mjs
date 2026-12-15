const MAX_LOGO_DATA_URL_LENGTH = 8 * 1024 * 1024;
const SUPPORTED_LOGO_DATA_URL = /^data:image\/(png|jpe?g|webp);base64,/i;
const FIREBASE_WEB_API_KEY = "AIzaSyC18nk8B1UlH2rWbhNtenceNnJooE-FIiA";
const DEFAULT_ADMIN_EMAIL = "itamardesign@gmail.com";
// gpt-5-mini was shut down on 2026-12-11; OpenAI's listed replacement comes first.
// If OpenAI retires a model again, the next one in the list is tried automatically.
const DEFAULT_OPENAI_MODELS = ["gpt-6.1-terra", "gpt-6-luna"];

const SYSTEM_PROMPT =
  "You are a senior brand strategist, creative director, visual identity analyst, and portfolio copywriter. Analyze the uploaded logo, infer the likely client name, industry, project type, brand tone, and applications, then generate a professional brand case study and industry relevant mockup plan. The output must be valid JSON only. Do not include markdown. Do not invent measurable business results. Write with confidence, clarity, and premium design language. Avoid clichés. Choose mockups that make real business sense for the inferred or supplied client industry.";

const INDUSTRY_MOCKUPS = {
  "SaaS / Tech": [
    "Website hero", "Dashboard UI", "Mobile app screen", "Pitch deck cover", "LinkedIn banner",
    "Office wall logo", "Laptop mockup", "Business card", "Conference booth", "Email signature",
  ],
  Cybersecurity: [
    "Dark dashboard", "Security report cover", "Website hero", "SOC interface", "Trade show booth",
    "LinkedIn ad", "Investor deck", "Office signage", "Laptop screen", "Business card",
  ],
  "Restaurant / Hospitality": [
    "Menu", "Facade signage", "Takeaway bag", "Napkin", "Staff apron", "Reservation card",
    "Instagram post", "Table card", "Packaging sticker", "Website homepage",
  ],
  "Wine / Food": [
    "Bottle label", "Gift box", "Poster", "Tasting card", "Restaurant menu placement",
    "Vineyard signage", "Social campaign", "Shipping box", "Retail shelf", "Website hero",
  ],
  "Real Estate": [
    "Signage", "Brochure", "Business card", "Website listing page", "Office wall",
    "Outdoor billboard", "Folder", "Social ad", "Property presentation", "Email signature",
  ],
  "Beauty / Wellness": [
    "Product packaging", "Treatment menu", "Instagram post", "Gift card", "Storefront",
    "Appointment card", "Website hero", "Shopping bag", "Label system", "Interior signage",
  ],
};

const responseSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "inferredClientName",
    "inferredIndustry",
    "inferredProjectType",
    "inferredBrandTone",
    "summary",
    "logoAnalysisPlaceholder",
    "mockups",
    "caseStudy",
    "linkedinPost",
    "behanceIntro",
    "websiteCaseStudyIntro",
  ],
  properties: {
    inferredClientName: { type: "string" },
    inferredIndustry: { type: "string" },
    inferredProjectType: { type: "string" },
    inferredBrandTone: { type: "string" },
    summary: { type: "string" },
    logoAnalysisPlaceholder: { type: "string" },
    mockups: {
      type: "array",
      minItems: 8,
      maxItems: 12,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "whyItMatters", "format", "imagePrompt"],
        properties: {
          name: { type: "string" },
          whyItMatters: { type: "string" },
          format: { type: "string", enum: ["square", "landscape", "portrait"] },
          imagePrompt: { type: "string" },
        },
      },
    },
    caseStudy: {
      type: "object",
      additionalProperties: false,
      required: [
        "projectOverview",
        "challenge",
        "strategy",
        "solution",
        "visualIdentitySystem",
        "applications",
        "impact",
      ],
      properties: {
        projectOverview: { type: "string" },
        challenge: { type: "string" },
        strategy: { type: "string" },
        solution: { type: "string" },
        visualIdentitySystem: { type: "string" },
        applications: { type: "string" },
        impact: { type: "string" },
      },
    },
    linkedinPost: { type: "string" },
    behanceIntro: { type: "string" },
    websiteCaseStudyIntro: { type: "string" },
  },
};

export function validateBrandCaseStudyRequest(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return "Request body must be a JSON object.";
  }

  if (typeof payload.logoDataUrl !== "string" || !payload.logoDataUrl.trim()) {
    return "A logo upload is required.";
  }

  if (!SUPPORTED_LOGO_DATA_URL.test(payload.logoDataUrl)) {
    return "Use a PNG, JPG, JPEG, or WebP logo so the AI can read it.";
  }

  if (payload.logoDataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
    return "Logo files must be 5 MB or smaller.";
  }

  for (const field of ["clientName", "industry", "projectType", "brandTone", "businessDescription", "optionalNotes"]) {
    if (payload[field] !== undefined && typeof payload[field] !== "string") {
      return `${field} must be a string.`;
    }
  }

  return null;
}

export async function verifyAdminToken(idToken, options = {}) {
  if (!idToken) {
    const error = new Error("Admin authentication is required.");
    error.status = 401;
    throw error;
  }

  const firebaseWebApiKey = options.firebaseWebApiKey || process.env.FIREBASE_WEB_API_KEY || FIREBASE_WEB_API_KEY;
  const verificationResponse = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseWebApiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    },
  );
  const verification = await readJsonResponse(verificationResponse);
  const email = verification?.users?.[0]?.email?.toLowerCase();
  const allowedEmail = (options.adminEmail || process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).toLowerCase();

  if (!verificationResponse.ok || email !== allowedEmail) {
    const error = new Error(
      verification?.error?.message || "This tool is restricted to the site administrator.",
    );
    error.status = verificationResponse.ok ? 403 : verificationResponse.status;
    throw error;
  }
}

// True when OpenAI rejects the model itself (retired, renamed or not available to this key)
export function isModelUnavailable(status, body) {
  const message = `${body?.error?.code || ""} ${body?.error?.message || ""}`;
  return (status === 400 || status === 404 || status === 403) && /model|deprecat|decommission|does not exist/i.test(message);
}

async function readJsonResponse(response) {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    const error = new Error("The upstream service returned an invalid JSON response.");
    error.status = response.ok ? 502 : response.status;
    throw error;
  }
}

function extractResponseText(response) {
  for (const item of response.output || []) {
    for (const content of item.content || []) {
      if (content.type === "output_text" && content.text) return content.text;
    }
  }
  return "";
}

function createOpenAIError(responseBody, fallbackMessage, status) {
  const code = responseBody?.error?.code;
  const type = responseBody?.error?.type;
  const upstreamMessage = responseBody?.error?.message;
  const error = new Error(upstreamMessage || fallbackMessage);

  if (
    status === 429 &&
    (
      type === "insufficient_quota" ||
      code === "credit_balance_exhausted" ||
      code === "organization_spend_limit_exceeded" ||
      code === "project_spend_limit_exceeded" ||
      code === "organization_usage_limit_exceeded"
    )
  ) {
    error.message =
      "OpenAI API quota or billing limit reached. Add API credits, increase the project/organization spend limit, or switch this site to an API key with available quota, then try again.";
  }

  error.status = status;
  return error;
}

export async function createBrandCaseStudy(payload, apiKey, idToken, options = {}) {
  await verifyAdminToken(idToken, options);

  const validationError = validateBrandCaseStudyRequest(payload);
  if (validationError) {
    const error = new Error(validationError);
    error.status = 400;
    throw error;
  }
  if (!apiKey) {
    const error = new Error("OPENAI_API_KEY is not configured on the server.");
    error.status = 503;
    throw error;
  }

  const suggestedMockups =
    INDUSTRY_MOCKUPS[payload.industry] ||
    "Choose practical mockups that demonstrate real business use, digital presence, credibility, sales value, and brand scalability.";

  const userPrompt = `Create the full brand case study package for this project:

Uploaded logo: visually analyze the supplied image.
Client name hint: ${payload.clientName?.trim() || "Infer from the logo text if readable; otherwise use a concise descriptive placeholder."}
Industry hint: ${payload.industry?.trim() || "Infer from the logo style, symbol, typography, color, and name."}
Project type hint: ${payload.projectType?.trim() || "Infer the most likely portfolio project type."}
Brand tone hint: ${payload.brandTone?.trim() || "Infer from the visual identity."}
Business description hint: ${payload.businessDescription?.trim() || "Infer a plausible business description from the logo. Mark inferred assumptions carefully without pretending they are facts."}
Optional notes: ${payload.optionalNotes?.trim() || "None provided"}

Industry mockup direction:
${Array.isArray(suggestedMockups) ? suggestedMockups.join(", ") : suggestedMockups}

Requirements:
- Analyze visible logo typography, symbol, color, composition, and perceived market position.
- Set inferredClientName, inferredIndustry, inferredProjectType, and inferredBrandTone from the supplied hints when present, otherwise from the logo.
- Set logoAnalysisPlaceholder to a real 2-4 sentence visual analysis of the uploaded logo. Mention uncertainty where needed.
- Generate 8 to 12 mockup directions that make practical sense for this exact industry.
- Every image prompt must describe a premium, photorealistic presentation scene and explicitly instruct the image model to use the supplied logo reference cleanly on the mockup.
- Treat every mockup as a horizontal portfolio visual for a 1920 by 1080 Works card. Keep the logo and important details inside safe margins.
- Do not invent statistics, awards, revenue, conversion lifts, or measured results.
- Make the impact section describe plausible qualitative value and intended outcomes only.
- Keep the writing specific, polished, and ready for a senior designer's portfolio.
- Avoid generic design buzzwords and inflated claims.`;

  const models = [...new Set([options.model || process.env.OPENAI_MODEL, ...DEFAULT_OPENAI_MODELS].filter(Boolean))];
  let openAIResponse;
  let responseBody;
  for (const model of models) {
  openAIResponse = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      instructions: SYSTEM_PROMPT,
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: userPrompt },
            { type: "input_image", image_url: payload.logoDataUrl, detail: "high" },
          ],
        },
      ],
      reasoning: { effort: "low" },
      text: {
        format: {
          type: "json_schema",
          name: "brand_case_study",
          strict: true,
          schema: responseSchema,
        },
      },
    }),
  });

  responseBody = await readJsonResponse(openAIResponse);
  if (openAIResponse.ok || !isModelUnavailable(openAIResponse.status, responseBody)) break;
  console.warn(`OpenAI model ${model} unavailable, trying the next one.`);
  }
  if (!openAIResponse.ok) {
    throw createOpenAIError(responseBody, "OpenAI could not generate the case study.", openAIResponse.status);
  }

  const outputText = extractResponseText(responseBody);
  if (!outputText) {
    const error = new Error("OpenAI returned an empty response.");
    error.status = 502;
    throw error;
  }

  let result;
  try {
    result = JSON.parse(outputText);
  } catch {
    const error = new Error("OpenAI returned invalid JSON for the case study.");
    error.status = 502;
    throw error;
  }
  return result;
}
