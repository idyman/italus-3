import { createBrandCaseStudy } from "../../server/brandCaseStudy.mjs";

export default async (request) => {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405, headers: { Allow: "POST" } });
  }

  try {
    const payload = await readRequestJson(request);
    const idToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const result = await createBrandCaseStudy(payload, process.env.OPENAI_API_KEY, idToken, {
      model: process.env.OPENAI_MODEL,
      adminEmail: process.env.ADMIN_EMAIL,
      firebaseWebApiKey: process.env.FIREBASE_WEB_API_KEY,
    });
    return Response.json(result);
  } catch (error) {
    console.error("Brand case study generation failed:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Generation failed." },
      { status: Number(error?.status) || 500 },
    );
  }
};

async function readRequestJson(request) {
  try {
    return await request.json();
  } catch {
    const error = new Error("Request body must be valid JSON.");
    error.status = 400;
    throw error;
  }
}
