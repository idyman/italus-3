import { isModelUnavailable, verifyAdminToken } from "./brandCaseStudy.mjs";

const ALLOWED_FORMATS = new Set(["square", "landscape", "portrait"]);
const IMAGE_SIZES = {
  square: "1024x1024",
  landscape: "1536x1024",
  portrait: "1024x1536",
};
// gpt-image-1 was shut down on 2026-10-23; newest first, older ones as fallbacks.
const DEFAULT_IMAGE_MODELS = ["gpt-image-2.6-flare", "gpt-image-2.5-flare", "gpt-image-2.6-sunburst"];
const MAX_LOGO_DATA_URL_LENGTH = 8 * 1024 * 1024;
const SUPPORTED_LOGO_DATA_URL = /^data:image\/(png|jpe?g|webp);base64,/i;

export function validateBrandImageRequest(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return "Request body must be a JSON object.";
  }
  if (typeof payload.prompt !== "string" || !payload.prompt.trim()) {
    return "An image prompt is required.";
  }
  if (payload.prompt.length > 4000) {
    return "The image prompt is too long.";
  }
  if (!ALLOWED_FORMATS.has(payload.format)) {
    return "Image format must be square, landscape, or portrait.";
  }
  if (payload.logoDataUrl !== undefined) {
    if (typeof payload.logoDataUrl !== "string" || !SUPPORTED_LOGO_DATA_URL.test(payload.logoDataUrl)) {
      return "Use a PNG, JPG, JPEG, or WebP logo so the AI can place it in mockups.";
    }
    if (payload.logoDataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
      return "Logo files must be 5 MB or smaller.";
    }
  }
  return null;
}

export async function createBrandImage(payload, apiKey, idToken, options = {}) {
  await verifyAdminToken(idToken, options);

  const validationError = validateBrandImageRequest(payload);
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

  const hasLogoReference = typeof payload.logoDataUrl === "string" && payload.logoDataUrl.trim();
  const endpoint = hasLogoReference
    ? "https://api.openai.com/v1/images/edits"
    : "https://api.openai.com/v1/images/generations";
  const prompt = hasLogoReference
    ? `${payload.prompt.trim()}\n\nUse the supplied logo image as the exact brand reference. Place it cleanly and legibly in the scene. Do not redesign, rename, misspell, or invent a different logo.`
    : payload.prompt.trim();

  const buildBody = (model, withFidelity) => hasLogoReference
    ? {
        model,
        images: [{ image_url: payload.logoDataUrl.trim() }],
        prompt,
        n: 1,
        size: IMAGE_SIZES[payload.format],
        quality: "medium",
        output_format: "jpeg",
        output_compression: 85,
        ...(withFidelity ? { input_fidelity: "high" } : {}),
      }
    : {
        model,
        prompt,
        n: 1,
        size: IMAGE_SIZES[payload.format],
        quality: "medium",
        output_format: "jpeg",
        output_compression: 85,
      };

  const models = [...new Set([options.imageModel || process.env.OPENAI_IMAGE_MODEL, ...DEFAULT_IMAGE_MODELS].filter(Boolean))];
  let response;
  let responseBody;
  outer: for (const model of models) {
    for (const withFidelity of [true, false]) {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildBody(model, withFidelity)),
      });
      responseBody = await readJsonResponse(response);
      if (response.ok) break outer;
      // Newer models may not take input_fidelity: retry once without it
      if (withFidelity && hasLogoReference && /input_fidelity/i.test(responseBody?.error?.message || "")) continue;
      if (isModelUnavailable(response.status, responseBody)) continue outer;
      break outer;
    }
  }
  if (!response.ok) {
    throw createOpenAIError(responseBody, "OpenAI could not generate the image.", response.status);
  }

  const image = responseBody?.data?.[0];
  if (!image?.b64_json) {
    const error = new Error("OpenAI returned an empty image.");
    error.status = 502;
    throw error;
  }

  return {
    imageDataUrl: `data:image/jpeg;base64,${image.b64_json}`,
    revisedPrompt: image.revised_prompt || prompt,
  };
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
