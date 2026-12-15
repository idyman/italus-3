import type {
  BrandCaseStudyRequest,
  BrandCaseStudyResponse,
  BrandImageRequest,
  BrandImageResponse,
} from "./types";
import { auth } from "../../../lib/firebase";

// On Firebase Hosting the AI runs as Cloud Functions (called directly: hosting rewrites cut off after 60s).
// On Netlify the old /api functions are used.
const FUNCTIONS_BASE = "https://europe-west1-italus-c3a03.cloudfunctions.net";
const onNetlify = typeof window !== "undefined" && /netlify\.app$/.test(window.location.hostname);
const endpoint = (name: "brandCaseStudy" | "brandImage") =>
  onNetlify ? (name === "brandCaseStudy" ? "/api/brand-case-study" : "/api/brand-image") : `${FUNCTIONS_BASE}/${name}`;

export async function generateBrandCaseStudy(
  project: BrandCaseStudyRequest,
): Promise<BrandCaseStudyResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Your admin session has expired. Sign in again.");
  }
  const idToken = await user.getIdToken();

  const response = await fetch(endpoint("brandCaseStudy"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(project),
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.error || "The case study could not be generated. Please try again.");
  }

  return payload as BrandCaseStudyResponse;
}

export async function generateBrandImage(payload: BrandImageRequest): Promise<BrandImageResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Your admin session has expired. Sign in again.");
  }
  const idToken = await user.getIdToken();

  const response = await fetch(endpoint("brandImage"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(body?.error || "The image could not be generated. Please try again.");
  }
  return body as BrandImageResponse;
}
