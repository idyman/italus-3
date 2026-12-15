import type {
  BrandCaseStudyRequest,
  BrandCaseStudyResponse,
  BrandImageRequest,
  BrandImageResponse,
} from "./types";
import { auth } from "../../../lib/firebase";

export async function generateBrandCaseStudy(
  project: BrandCaseStudyRequest,
): Promise<BrandCaseStudyResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Your admin session has expired. Sign in again.");
  }
  const idToken = await user.getIdToken();

  const response = await fetch("/api/brand-case-study", {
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

  const response = await fetch("/api/brand-image", {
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
